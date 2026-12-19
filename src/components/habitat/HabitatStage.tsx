import { Component, lazy, Suspense, useEffect, useState, type ReactNode } from 'react';

// The 3D bundle (three, react-three-fiber) is its own chunk, fetched only after the page has hydrated.
const HabitatScene = lazy(() => import('./HabitatScene'));

type Status = 'loading' | 'ready' | 'failed';

/** If the scene fails to load or start, the stage reports it instead of crashing the page. */
class SceneBoundary extends Component<{ onError: () => void; children: ReactNode }> {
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

/**
 * The page's single island: a finite, labelled region above the portfolio's Sections that shows
 * the 3D Habitat. It renders no scene and no message on the server and on the first client render,
 * so the static HTML is the whole page; the scene is imported only after hydration.
 */
export default function HabitatStage() {
  const [mounted, setMounted] = useState(false);
  const [status, setStatus] = useState<Status>('loading');

  useEffect(() => setMounted(true), []);

  return (
    <div className="habitat-stage" role="region" aria-label="Guinea pig habitat, a 3D view">
      {mounted && status !== 'failed' && (
        <div className="habitat-stage-canvas" aria-hidden="true">
          <SceneBoundary onError={() => setStatus('failed')}>
            <Suspense fallback={null}>
              <HabitatScene onReady={() => setStatus('ready')} />
            </Suspense>
          </SceneBoundary>
        </div>
      )}
      {mounted && status !== 'ready' && (
        <p className="habitat-stage-status" role="status">
          {status === 'loading'
            ? 'Loading the habitat.'
            : 'The 3D habitat could not start. The portfolio below works without it.'}
        </p>
      )}
    </div>
  );
}
