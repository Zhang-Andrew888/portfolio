import { Component, lazy, Suspense, useEffect, useState, type ReactNode } from 'react';
import { REDUCED_MOTION_QUERY, isPlainMode, shouldRunMotion } from '../../scripts/motion';
import { gateStage } from './gate';
import {
  classifyStageFailure,
  createStageLifecycle,
  type StageLifecycle,
  type StageStatus,
} from './lifecycle';
import { detectWebGL } from './webgl';

// The 3D chunk (three, React Three Fiber, drei and the scene) loads only when this renders.
const StageCanvas = lazy(() => import('./StageCanvas'));

interface Session {
  lifecycle: StageLifecycle;
}

interface BoundaryProps {
  lifecycle: StageLifecycle;
  children: ReactNode;
}

/** Catches a failed chunk import and any render error from the scene. The Visitor sees nothing. */
class StageBoundary extends Component<BoundaryProps, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    this.props.lifecycle.fail(classifyStageFailure(error));
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}

function writeStage(value: 'loading' | 'ready' | 'off') {
  document.documentElement.dataset.stage = value;
}

/**
 * The page's one hydrated island. It renders nothing until the page has hydrated, then mounts
 * the 3D canvas if WebGL works and Plain Mode is off. Any failure ends at `data-stage="off"` for
 * the rest of the visit. Plain Mode unmounts the canvas and brings it back when it ends.
 */
export default function SectionStage() {
  const [session, setSession] = useState<Session | null>(null);
  const [motion, setMotion] = useState(false);

  useEffect(() => {
    let current: StageLifecycle | null = null;
    let failed = false;

    const stop = () => {
      current?.dispose();
      current = null;
      setSession(null);
    };

    const onStatus = (status: StageStatus) => {
      if (status.kind === 'fallback') {
        failed = true;
        stop();
        writeStage('off');
      } else {
        writeStage(status.kind);
      }
    };

    writeStage('loading');
    const webgl = detectWebGL(() => document.createElement('canvas'));

    const sync = () => {
      if (failed) return;
      const gate = gateStage({ webgl, plain: isPlainMode() });
      if (gate === 'unsupported') {
        failed = true;
        writeStage('off');
      } else if (gate === 'plain') {
        if (current) stop();
        writeStage('off');
      } else if (!current) {
        current = createStageLifecycle(onStatus);
        writeStage('loading');
        setMotion(shouldRunMotion());
        setSession({ lifecycle: current });
      }
    };

    sync();

    const observer = new MutationObserver(sync);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-plain'],
    });
    const reducedMotion = window.matchMedia(REDUCED_MOTION_QUERY);
    const onMotionChange = () => setMotion(shouldRunMotion());
    reducedMotion.addEventListener('change', onMotionChange);

    return () => {
      observer.disconnect();
      reducedMotion.removeEventListener('change', onMotionChange);
      current?.dispose();
    };
  }, []);

  if (!session) return null;

  return (
    <StageBoundary lifecycle={session.lifecycle}>
      <Suspense fallback={null}>
        <StageCanvas lifecycle={session.lifecycle} motion={motion} />
      </Suspense>
    </StageBoundary>
  );
}
