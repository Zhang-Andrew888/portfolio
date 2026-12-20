import type {
  RouteCameraPort,
  RouteController,
  RouteControllerOptions,
  RouteControls,
  RouteDocumentLock,
  RouteDocumentPort,
  RouteMode,
  RouteSnapshot,
} from './contracts';
import { nearestStop, normalizeProgress } from './definition';

const noop = () => {};

interface Subscription {
  readonly listener: () => void;
  active: boolean;
}

/**
 * The route's single owner of mode, logical progress and holds. It never touches the browser: the scene and the document are
 * reached only through injected ports, so every outcome here can be tested without a renderer.
 *
 * While held, progress cannot change, so the logical point saved by the first hold is simply `progress` itself.
 */
export function createRouteController({ onFault }: RouteControllerOptions = {}): RouteController {
  let mode: RouteMode = 'inactive';
  let progress = 0;
  let disposed = false;
  let camera: RouteCameraPort | null = null;
  let document: RouteDocumentPort | null = null;
  let lock: RouteDocumentLock | null = null;
  let holdCount = 0;
  let restoring = false;
  let savedProgress: number | null = null;
  /** Bumped whenever holds are dropped wholesale, so releases handed out earlier can no longer count. */
  let holdEpoch = 0;
  /** A guided / reduced-motion change that arrived during a hold and waits for the final release. */
  let pendingMode: RouteMode | null = null;
  let subscriptions: Subscription[] = [];
  let snapshot: RouteSnapshot = createSnapshot();

  function createSnapshot(): RouteSnapshot {
    return Object.freeze({ mode, progress, stop: nearestStop(progress), isHeld: holdCount > 0 || restoring });
  }

  function contain(action: () => void) {
    try {
      action();
    } catch (error) {
      onFault?.(error);
    }
  }

  function acquisitionInvalidated(epoch: number) {
    return disposed || mode === 'inactive' || epoch !== holdEpoch || holdCount === 0;
  }

  function publish() {
    const next = createSnapshot();
    if (
      next.mode === snapshot.mode &&
      next.progress === snapshot.progress &&
      next.stop === snapshot.stop &&
      next.isHeld === snapshot.isHeld
    ) {
      return;
    }
    snapshot = next;
    for (const subscription of subscriptions.slice()) {
      if (subscription.active) contain(subscription.listener);
    }
  }

  /** Gives the document back, invalidates every outstanding release and forgets any pending mode. The scene is left alone. */
  function dropHolds() {
    holdEpoch += 1;
    holdCount = 0;
    pendingMode = null;
    const dropped = lock;
    lock = null;
    const alreadyRestoring = restoring;
    restoring = true;
    if (dropped) contain(() => dropped.restore());
    if (!alreadyRestoring) {
      restoring = false;
      savedProgress = null;
    }
  }

  /** An adapter failed: the route can no longer be trusted, so let go of everything and leave the HTML alone. */
  function fail(error: unknown) {
    mode = 'inactive';
    dropHolds();
    onFault?.(error);
    if (!restoring) publish();
  }

  /** Returns whether the scene accepted the write. */
  function show(at: number): boolean {
    if (!camera) return true;
    try {
      camera.apply(at);
      return true;
    } catch (error) {
      fail(error);
      return false;
    }
  }

  function finishHold() {
    const finished = lock;
    lock = null;
    const point = savedProgress ?? progress;
    const epoch = holdEpoch;
    restoring = true;
    if (finished) {
      try {
        finished.restore();
      } catch (error) {
        fail(error);
        restoring = false;
        savedProgress = null;
        publish();
        return;
      }
    }
    if (disposed || epoch !== holdEpoch || mode === 'inactive') {
      restoring = false;
      savedProgress = null;
      publish();
      return;
    }
    const reducing = pendingMode === 'reduced-motion';
    if (pendingMode) {
      mode = pendingMode;
      pendingMode = null;
    }
    progress = point;
    const cameraRestored = mode !== 'guided' || show(point);
    const stillCurrent = !disposed && epoch === holdEpoch && mode !== 'inactive';
    if (finished && cameraRestored && stillCurrent && !reducing) {
      try {
        finished.resume();
      } catch (error) {
        fail(error);
      }
    }
    restoring = false;
    savedProgress = null;
    publish();
  }

  function hold(): () => void {
    if (disposed || mode === 'inactive' || restoring) return noop;
    const first = holdCount === 0;
    const epoch = holdEpoch;
    if (first) {
      savedProgress = progress;
      holdCount = 1;
    } else {
      holdCount += 1;
    }
    if (first && document) {
      try {
        const acquired = document.lock();
        if (acquisitionInvalidated(epoch)) {
          const alreadyRestoring = restoring;
          restoring = true;
          contain(() => acquired.restore());
          if (!alreadyRestoring) restoring = false;
          return noop;
        }
        lock = acquired;
      } catch (error) {
        if (!disposed && epoch === holdEpoch) fail(error);
        return noop;
      }
    }
    let released = false;
    publish();
    return () => {
      if (released || epoch !== holdEpoch) return;
      released = true;
      holdCount -= 1;
      if (holdCount === 0) finishHold();
    };
  }

  function subscribe(listener: () => void): () => void {
    if (disposed) return noop;
    const subscription: Subscription = { listener, active: true };
    subscriptions.push(subscription);
    return () => {
      subscription.active = false;
      subscriptions = subscriptions.filter((entry) => entry !== subscription);
    };
  }

  const controls: RouteControls = Object.freeze({ getSnapshot: () => snapshot, subscribe, hold });

  return {
    controls,

    attachCamera(port) {
      if (disposed) return noop;
      camera = port;
      if (mode === 'guided' && holdCount === 0) {
        show(progress);
        publish();
      }
      return () => {
        if (camera === port) camera = null;
      };
    },

    attachDocument(port) {
      if (disposed) return noop;
      document = port;
      return () => {
        if (document !== port) return;
        document = null;
        const detached = lock;
        lock = null;
        if (detached) {
          try {
            detached.restore();
          } catch (error) {
            fail(error);
          }
        }
      };
    },

    setMode(next) {
      if (disposed) return;
      if (next === 'inactive') {
        if (mode === 'inactive' && holdCount === 0) return;
        mode = 'inactive';
        dropHolds();
        publish();
        return;
      }
      if (holdCount > 0) {
        pendingMode = next === mode ? null : next;
        return;
      }
      if (next === mode) return;
      mode = next;
      if (mode === 'guided') show(progress);
      publish();
    },

    setProgress(next) {
      const value = normalizeProgress(next);
      if (disposed || mode !== 'guided' || holdCount > 0 || restoring || value === progress) return;
      progress = value;
      show(progress);
      publish();
    },

    dispose() {
      if (disposed) return;
      disposed = true;
      mode = 'inactive';
      dropHolds();
      camera = null;
      document = null;
      publish();
      for (const subscription of subscriptions) subscription.active = false;
      subscriptions = [];
    },
  };
}
