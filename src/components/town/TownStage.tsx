import { Component, lazy, Suspense, useEffect, useState, type ReactNode } from 'react';
import { detectWebGL } from '../stage/webgl';

// three and the scene load only when this renders.
const TownScene = lazy(() => import('./TownScene'));

class SceneBoundary extends Component<{ onError(): void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch() {
    this.props.onError();
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}

/** Mounts the 3D town when WebGL works. Without it the page stays plain readable HTML. */
export default function TownStage() {
  const [on, setOn] = useState(false);

  useEffect(() => {
    setOn(detectWebGL(() => document.createElement('canvas')));
    return () => {
      delete document.documentElement.dataset.town;
      delete document.documentElement.dataset.stage;
    };
  }, []);

  if (!on) return null;

  const off = () => {
    delete document.documentElement.dataset.town;
      delete document.documentElement.dataset.stage;
    setOn(false);
  };

  return (
    <SceneBoundary onError={off}>
      <Suspense fallback={null}>
        <TownScene onLost={off} />
      </Suspense>
    </SceneBoundary>
  );
}
