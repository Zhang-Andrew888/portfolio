import { Component, lazy, Suspense, useEffect, useState, type ReactNode } from 'react';
import { REDUCED_MOTION_QUERY } from '../../scripts/motion';
import { canRenderHerd, detectWebGL, type HerdEnvironment } from './canRenderHerd';

// The 3D bundle (three, react-three-fiber) is its own chunk, fetched only once the layer may draw.
const HerdScene = lazy(() => import('./HerdScene'));

function pageEnvironment(webgl: boolean): HerdEnvironment {
  return {
    webgl,
    root: document.documentElement,
    matchMedia: (query) => window.matchMedia(query),
  };
}

/** If the scene fails to start (for example, the GPU refuses a context), the page stays as is. */
class SceneBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}

/**
 * The single persistent layer behind the page for the Herd. It renders nothing on the server and on
 * the first client render, so the static HTML is the whole page; after that it draws only when
 * WebGL, Plain Mode and reduced motion allow, and re-checks when the Visitor toggles Plain Mode.
 */
export default function HerdLayer() {
  const [active, setActive] = useState(false);

  useEffect(() => {
    const webgl = detectWebGL(() => document.createElement('canvas'));
    const update = () => setActive(canRenderHerd(pageEnvironment(webgl)));
    update();

    const plainObserver = new MutationObserver(update);
    plainObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-plain'],
    });
    const motion = window.matchMedia(REDUCED_MOTION_QUERY);
    motion.addEventListener('change', update);
    return () => {
      plainObserver.disconnect();
      motion.removeEventListener('change', update);
    };
  }, []);

  if (!active) return null;

  return (
    <div className="herd-layer habitat-decor" aria-hidden="true">
      <SceneBoundary>
        <Suspense fallback={null}>
          <HerdScene />
        </Suspense>
      </SceneBoundary>
    </div>
  );
}
