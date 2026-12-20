import { Component, lazy, Suspense, useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import {
  classifyStageFailure,
  createStageLifecycle,
  type FallbackReason,
  type StageLifecycle,
  type StageStatus,
} from './contracts';
import { useHabitatPresentation } from './useHabitatPresentation';
import { createRouteController } from './route/controller';
import { RouteProvider } from './route/RouteContext';
import { canActivateRoute, createBrowserScrollAdapter } from './route/scroll';
import { createBrowserDocumentPort } from './route/scrollLock';

// The 3D bundle (three, react-three-fiber) is its own chunk, fetched only after the page has hydrated.
const HabitatScene = lazy(() => import('./HabitatScene'));

const FALLBACK_MESSAGES: Record<FallbackReason, string> = {
  unsupported: 'This browser cannot show the 3D habitat. The portfolio below works without it.',
  'initialization-failed': 'The 3D habitat could not start. The portfolio below works without it.',
  'context-lost': 'The 3D habitat stopped. Reload to try it again. The portfolio below still works.',
};

/** If the scene fails to load or draw, the stage learns the error instead of the page crashing. */
class SceneBoundary extends Component<{ onError: (error: unknown) => void; children: ReactNode }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    this.props.onError(error);
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}

/**
 * The page's single island: a finite, labelled region above the portfolio's Sections that shows
 * the 3D Habitat. It renders no scene and no message on the server and on the first client render,
 * so the static HTML is the whole page; the scene is imported only after hydration. Any failure
 * (no WebGL, a failed import or render, a lost context) unmounts the scene, releasing its renderer,
 * and stays in fallback for the visit: nothing retries.
 */
export default function HabitatStage() {
  const [mounted, setMounted] = useState(false);
  const [status, setStatus] = useState<StageStatus>({ kind: 'loading' });
  const lifecycle = useRef<StageLifecycle | null>(null);
  const presentation = useHabitatPresentation();
  const stage = useRef<HTMLDivElement>(null);
  const [cameraReady, setCameraReady] = useState(false);
  const [tourReady, setTourReady] = useState(false);
  const [routeFailed, setRouteFailed] = useState(false);
  const routeLive = useRef(false);
  const [controller] = useState(() => createRouteController({
    // Stop every start path now, not after the next render: a failed route never reactivates.
    onFault: () => { routeLive.current = false; setRouteFailed(true); },
  }));

  useEffect(() => {
    const created = createStageLifecycle(setStatus);
    lifecycle.current = created;
    setMounted(true);
    return () => {
      created.dispose();
      controller.dispose();
      lifecycle.current = null;
    };
  }, [controller]);

  const onReady = useCallback(() => lifecycle.current?.ready(), []);
  const onCameraReady = useCallback(() => setCameraReady(true), []);
  const onContextLost = useCallback(() => lifecycle.current?.fail('context-lost'), []);
  const onError = useCallback(
    (error: unknown) => lifecycle.current?.fail(classifyStageFailure(error)),
    [],
  );

  const reducedMotion = useRef(presentation.reducedMotion);
  reducedMotion.current = presentation.reducedMotion;
  useEffect(() => {
    if (!routeLive.current) return;
    if (presentation.reducedMotion) controller.setMode('reduced-motion');
    else if (controller.controls.getSnapshot().isHeld && controller.controls.getSnapshot().mode === 'guided') {
      controller.setMode('guided');
    }
    window.dispatchEvent(new Event('scroll'));
  }, [controller, presentation.reducedMotion]);

  useEffect(() => {
    const element = stage.current;
    if (!element || status.kind !== 'ready' || !cameraReady || routeFailed) {
      return;
    }

    const detachStaticDocument = controller.attachDocument(createBrowserDocumentPort({ window, document }));
    routeLive.current = true;
    if (reducedMotion.current) controller.setMode('reduced-motion');
    let disposed = false;
    let adapter: ReturnType<typeof createBrowserScrollAdapter> | null = null;
    let starting = false;
    const start = async () => {
      starting = true;
      // Import before changing the finite stage's height: loading must never create an empty tour.
      const [{ gsap }, { ScrollTrigger }] = await Promise.all([import('gsap'), import('gsap/ScrollTrigger')]);
      if (disposed || !routeLive.current || reducedMotion.current || controller.controls.getSnapshot().isHeld ||
        !canActivateRoute(element, document)) { starting = false; return; }
      gsap.registerPlugin(ScrollTrigger);
      adapter?.dispose();
      if (controller.controls.getSnapshot().mode === 'inactive') controller.setMode('guided');
      adapter = createBrowserScrollAdapter({
        stage: element,
        controller,
        onDeactivate() {
          element.removeAttribute('data-tour-active');
          setTourReady(!!element.querySelector('.habitat-tour-guide')?.contains(document.activeElement));
        },
        getDistance: () => window.innerHeight * (window.innerWidth < 768 ? 5 : 6),
        createTrigger(config) {
          element.dataset.tourActive = 'true';
          return ScrollTrigger.create(config);
        },
      });
      const activated = await adapter.activate();
      starting = false;
      if (disposed || !routeLive.current) return;
      if (activated && !reducedMotion.current) {
        controller.setMode('guided');
        setTourReady(true);
      } else controller.setMode('reduced-motion');
    };
    const maybeStart = () => {
      if (starting || !routeLive.current || reducedMotion.current || controller.controls.getSnapshot().isHeld ||
        controller.controls.getSnapshot().mode === 'guided' || !canActivateRoute(element, document)) return;
      void start().catch(() => {
        if (disposed) return;
        adapter?.dispose();
        element.removeAttribute('data-tour-active');
        controller.setMode('inactive');
        setRouteFailed(true);
      });
    };
    window.addEventListener('scroll', maybeStart, { passive: true });
    maybeStart();
    return () => {
      disposed = true;
      routeLive.current = false;
      window.removeEventListener('scroll', maybeStart);
      // Drop holds and the lock first, so the adapter measures the reader's real position as it removes the pin.
      controller.setMode('inactive');
      adapter?.dispose();
      detachStaticDocument();
      element.removeAttribute('data-tour-active');
      // Keep the skip link mounted while it has focus, so removing the tour does not drop the reader's place.
      setTourReady(!!element.querySelector('.habitat-tour-guide')?.contains(document.activeElement));
    };
  }, [cameraReady, controller, routeFailed, status.kind]);

  return (
    <RouteProvider controls={controller.controls}>
      <div
        ref={stage}
        className="habitat-stage"
        role="region"
        aria-label="Guinea pig habitat, a 3D view"
        data-stage-status={status.kind}
        data-stage-reason={status.kind === 'fallback' ? status.reason : undefined}
        data-stage-mood={presentation.mood}
        data-stage-reduced-motion={presentation.reducedMotion}
      >
        {mounted && status.kind !== 'fallback' && (
          <div className="habitat-stage-canvas" aria-hidden="true">
            <SceneBoundary onError={onError}>
              <Suspense fallback={null}>
                <HabitatScene
                  onReady={onReady}
                  onContextLost={onContextLost}
                  onCameraReady={onCameraReady}
                  controller={controller}
                  presentation={presentation}
                />
              </Suspense>
            </SceneBoundary>
          </div>
        )}
        {mounted && status.kind !== 'ready' && (
          <p className="habitat-stage-status" role="status">
            {status.kind === 'loading' ? 'Loading the habitat.' : FALLBACK_MESSAGES[status.reason]}
          </p>
        )}
        {tourReady && status.kind === 'ready' && (
          <div className="habitat-tour-guide" onBlur={(event) => {
            if (controller.controls.getSnapshot().mode !== 'guided' &&
              !event.currentTarget.contains(event.relatedTarget)) setTourReady(false);
          }}>
            <a href="#portfolio-content" onClick={(event) => {
              if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
              // Let the native anchor own scrolling and its single history entry.
              document.getElementById('portfolio-content')?.focus({ preventScroll: true });
            }}>Skip habitat tour</a>
            <p>Scroll to explore the Habitat.</p>
          </div>
        )}
      </div>
    </RouteProvider>
  );
}
