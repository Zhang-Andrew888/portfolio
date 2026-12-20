import type { RouteController, RouteDocumentPort } from './contracts';
import { createBrowserDocumentPort, type ScrollLockEnvironment } from './scrollLock';

/** The narrow GSAP boundary; injected in tests without pretending to implement a browser pin. */
export interface RouteTriggerPort {
  readonly start: number;
  readonly end: number;
  refresh(): void;
  update(): void;
  disable(revert: boolean): void;
  enable(reset: boolean, refresh: boolean): void;
  kill(revert: boolean): void;
}

export interface RouteTriggerConfig {
  readonly trigger: HTMLElement;
  readonly pin: HTMLElement;
  readonly pinSpacing: true;
  readonly start: 'top top';
  readonly end: () => string;
  readonly onUpdate: () => void;
  readonly onRefreshInit: () => void;
  readonly onRefresh: () => void;
}

export interface BrowserScrollOptions {
  /** Remove host tour sizing synchronously, before the visible HTML anchor is restored. */
  readonly onDeactivate?: () => void;
  readonly stage: HTMLElement;
  readonly controller: RouteController;
  /** Tour length in CSS pixels, supplied by the host. */
  readonly getDistance: () => number;
  readonly environment?: ScrollLockEnvironment;
  readonly documentPort?: RouteDocumentPort;
  readonly createTrigger?: (config: RouteTriggerConfig) => RouteTriggerPort | Promise<RouteTriggerPort>;
}

async function createGSAPTrigger(config: RouteTriggerConfig, canCreate: () => boolean): Promise<RouteTriggerPort | null> {
  // Source: https://gsap.com/docs/v3/Plugins/ScrollTrigger/
  const [{ gsap }, { ScrollTrigger }] = await Promise.all([import('gsap'), import('gsap/ScrollTrigger')]);
  if (!canCreate()) return null;
  gsap.registerPlugin(ScrollTrigger);
  return ScrollTrigger.create(config);
}

/** Re-arm only before the tour starts, without taking focus from another Section or control. */
export function canActivateRoute(stage: HTMLElement, document: Pick<Document, 'activeElement' | 'body'>): boolean {
  const top = stage.getBoundingClientRect().top;
  const focused = document.activeElement;
  return Number.isFinite(top) && top >= 0 &&
    (!focused || focused === document.body || stage.contains(focused));
}

/** One native document-scroll trigger, with no timeline, scrub tween or second spacer. */
export function createBrowserScrollAdapter({
  stage, controller, getDistance, environment, documentPort, onDeactivate, createTrigger,
}: BrowserScrollOptions) {
  let trigger: RouteTriggerPort | null = null;
  let detachDocument: (() => void) | null = null;
  let activation: Promise<boolean> | null = null;
  let disposed = false;
  let suspended = false;
  let lastDistance = 0;
  let measuredWidth = 0;
  let measuredHeight = 0;
  let restoring = false;
  let lastScrollY = 0;
  let readingAnchor: { element: Element; top: number } | null = null;
  let saved: { y: number; start: number; end: number; progress: number } | null = null;
  const browser = environment ?? { window, document };

  const staticDocument = documentPort ?? createBrowserDocumentPort(browser);
  detachDocument = controller.attachDocument(staticDocument);

  /** Removes the pin and its spacer, then keeps the reader on the same HTML (or the static Habitat from inside the tour). */
  function removePin() {
    if (!trigger) return;
    captureReadingAnchor();
    const y = browser.window.scrollY;
    const end = trigger.end;
    const span = end - trigger.start;
    const anchor = y > end && readingAnchor?.element.isConnected ? readingAnchor : null;
    const focused = browser.document.activeElement as HTMLElement | null;
    const restoreFocus = focused && stage.contains(focused) && typeof focused.focus === 'function';
    suspended = true;
    const removed = trigger;
    trigger = null;
    try {
      removed.kill(true);
    } finally {
      // Reverting a pin reparents the stage and can blur its focused link.
      if (restoreFocus && browser.document.activeElement !== focused) focused.focus({ preventScroll: true });
      onDeactivate?.();
      const nextY = anchor ? browser.window.scrollY + anchor.element.getBoundingClientRect().top - anchor.top
        : y > end ? y - span : Math.min(y, end - span);
      if (Number.isFinite(nextY) && Math.abs(browser.window.scrollY - nextY) > 0.0001) {
        browser.window.scrollTo(browser.window.scrollX, nextY);
      }
    }
  }

  function deactivate() {
    if (!trigger) return;
    try {
      removePin();
    } finally {
      detachDocument?.();
      detachDocument = controller.attachDocument(staticDocument);
      suspended = false;
      saved = null;
      restoring = false;
    }
  }

  let observedMode = controller.controls.getSnapshot().mode;
  const unsubscribe = controller.controls.subscribe(() => {
    const snapshot = controller.controls.getSnapshot();
    const previousMode = observedMode;
    observedMode = snapshot.mode;
    if (snapshot.mode === 'reduced-motion' && !snapshot.isHeld) deactivate();
    // Reactivation must use the current document position before a new hold can capture progress.
    else if (snapshot.mode === 'guided' && previousMode === 'reduced-motion') synchronize();
  });

  function saveRefresh(y: number) {
    if (!trigger || suspended || disposed || saved) return;
    saved = {
      y, start: trigger.start, end: trigger.end,
      progress: controller.controls.getSnapshot().progress,
    };
    restoring = true;
  }

  function beforeRefresh() {
    // GSAP may revert its pin for orientation before refreshInit, temporarily shifting scrollY.
    saveRefresh(lastScrollY);
  }

  function onResize() {
    if (disposed || suspended || !trigger) return;
    if (browser.window.matchMedia?.('(pointer: coarse)').matches && browser.window.innerWidth === measuredWidth) return;
    // Browser scroll anchoring may already have shifted scrollY after layout. Use the last scroll observation.
    saveRefresh(lastScrollY);
    trigger.refresh();
  }

  function afterRefresh() {
    const previous = saved;
    saved = null;
    if (previous && trigger && trigger.end > trigger.start && !suspended && !disposed) {
      // Inside the tour preserve the logical point. Below it preserve the HTML offset from the pin's end.
      const anchor = previous.y > previous.end && readingAnchor?.element.isConnected ? readingAnchor : null;
      const y = anchor ? browser.window.scrollY + anchor.element.getBoundingClientRect().top - anchor.top
        : previous.y < previous.start ? previous.y
        : previous.y > previous.end ? previous.y + trigger.end - previous.end
        : trigger.start + previous.progress * (trigger.end - trigger.start);
      if (Number.isFinite(y) && Math.abs(browser.window.scrollY - y) > 0.0001) {
        browser.window.scrollTo(browser.window.scrollX, y);
      }
    }
    restoring = false;
    synchronize();
    captureReadingAnchor();
  }

  function boundsProgress(y: number, current: RouteTriggerPort): number | null {
    const span = current.end - current.start;
    if (!Number.isFinite(y) || !Number.isFinite(current.start) || !Number.isFinite(span) || span <= 0) return null;
    return Math.max(0, Math.min(1, (y - current.start) / span));
  }

  function synchronize() {
    if (!disposed && !suspended && !restoring && trigger) {
      // GSAP has no finally around its refresh callbacks; never let a bad measurement interrupt its refresh.
      try {
        const progress = boundsProgress((environment?.window ?? window).scrollY, trigger);
        if (progress !== null) controller.setProgress(progress);
      } catch {
        // Keep the last logical point until the browser has valid bounds again.
      }
    }
  }

  function captureReadingAnchor() {
    if (disposed || suspended || restoring || !trigger) return;
    lastScrollY = browser.window.scrollY;
    if (browser.window.scrollY > trigger.end) {
      const element = browser.document.elementFromPoint?.(browser.window.innerWidth / 2, browser.window.innerHeight / 2);
      readingAnchor = element ? { element, top: element.getBoundingClientRect().top } : null;
    } else {
      readingAnchor = null;
    }
  }

  function distance() {
    // GSAP calls this during refresh; retain the last valid measurement instead of throwing inside GSAP.
    try {
      const { innerWidth: width, innerHeight: height } = browser.window;
      const phone = browser.window.matchMedia?.('(pointer: coarse)').matches;
      // On touch browsers height alone changes with the toolbar. R3F reframes independently;
      // retain the tour span until width/orientation changes. GSAP batches native resize refreshes.
      if (!phone || width !== measuredWidth || measuredHeight === 0) {
        const value = getDistance();
        if (Number.isFinite(value) && value > 0) {
          lastDistance = value;
          measuredWidth = width;
          measuredHeight = height;
        }
      }
    } catch {
      // The validated activation distance remains usable.
    }
    return `+=${lastDistance}`;
  }

  return {
    /** True only when a trigger is available; a deferred activation must not enter guided mode. */
    activate(): Promise<boolean> {
      if (disposed || controller.controls.getSnapshot().isHeld) return Promise.resolve(false);
      if (trigger) return Promise.resolve(true);
      if (activation) return activation;
      if (!canActivateRoute(stage, browser.document)) {
        return Promise.resolve(false);
      }
      activation = (async () => {
        const initialDistance = getDistance();
        if (!Number.isFinite(initialDistance) || initialDistance <= 0) {
          throw new RangeError('Habitat tour distance must be positive.');
        }
        lastDistance = initialDistance;
        measuredWidth = browser.window.innerWidth;
        measuredHeight = browser.window.innerHeight;
        const canCreate = () => !disposed && !controller.controls.getSnapshot().isHeld &&
          canActivateRoute(stage, browser.document);
        const config: RouteTriggerConfig = {
          trigger: stage,
          pin: stage,
          pinSpacing: true,
          start: 'top top',
          end: distance,
          onUpdate: synchronize,
          onRefreshInit: beforeRefresh,
          onRefresh: afterRefresh,
        };
        const created = await (createTrigger ? createTrigger(config) : createGSAPTrigger(config, canCreate));
        if (!created) return false;
        if (disposed || controller.controls.getSnapshot().isHeld) {
          created.kill(true);
          if (!disposed) onDeactivate?.();
          return false;
        }
        trigger = created;
        try {
          // Source: https://gsap.com/docs/v3/Plugins/ScrollTrigger/disable()/
          // disable(false) retains the current pin while stopping trigger updates.
          detachDocument?.();
          detachDocument = controller.attachDocument({
            lock() {
              const current = trigger;
              if (!current || disposed) throw new Error('Habitat tour is unavailable.');
              const progress = controller.controls.getSnapshot().progress;
              suspended = true;
              current.disable(false);
              let locked;
              try {
                locked = (documentPort ?? createBrowserDocumentPort(browser)).lock();
              } catch (error) {
                suspended = false;
                current.enable(false, false);
                throw error;
              }
              return {
                restore: () => locked.restore(),
                resume: () => {
                  if (disposed) return;
                  // Source: https://gsap.com/docs/v3/Plugins/ScrollTrigger/enable()/
                  // Both flags are false to retain progress; refresh is always needed because a global GSAP refresh
                  // can revert the pin while this trigger is disabled.
                  current.enable(false, false);
                  current.refresh();
                  const y = current.start + progress * (current.end - current.start);
                  if (Math.abs(browser.window.scrollY - y) > 0.0001) {
                    browser.window.scrollTo(browser.window.scrollX, y);
                  }
                  suspended = false;
                  current.update();
                },
              };
            },
          });
          browser.window.addEventListener('scroll', captureReadingAnchor, { passive: true });
          browser.window.addEventListener('resize', onResize, { passive: true });
          captureReadingAnchor();
          synchronize();
          return true;
        } catch (error) {
          detachDocument?.();
          detachDocument = null;
          trigger = null;
          created.kill(true);
          throw error;
        }
      })().finally(() => { activation = null; });
      return activation;
    },

    refresh() {
      if (!trigger || disposed) return;
      if (suspended) return;
      trigger.refresh();
      synchronize();
    },

    dispose() {
      if (disposed) return;
      unsubscribe();
      browser.window.removeEventListener('scroll', captureReadingAnchor);
      browser.window.removeEventListener('resize', onResize);
      try {
        // A held document reports no scroll position: give it back first, then measure the reader's place.
        detachDocument?.();
        detachDocument = null;
        removePin();
      } finally {
        disposed = true;
        trigger = null;
        saved = null;
        readingAnchor = null;
      }
    },
  };
}
