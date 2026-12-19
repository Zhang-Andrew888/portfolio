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
  readonly onRefresh: () => void;
}

export interface BrowserScrollOptions {
  readonly stage: HTMLElement;
  readonly controller: RouteController;
  /** Tour length in CSS pixels, supplied by the host. */
  readonly getDistance: () => number;
  readonly environment?: ScrollLockEnvironment;
  readonly documentPort?: RouteDocumentPort;
  readonly createTrigger?: (config: RouteTriggerConfig) => RouteTriggerPort | Promise<RouteTriggerPort>;
}

async function createGSAPTrigger(config: RouteTriggerConfig): Promise<RouteTriggerPort> {
  // Source: https://gsap.com/docs/v3/Plugins/ScrollTrigger/
  const [{ gsap }, { ScrollTrigger }] = await Promise.all([import('gsap'), import('gsap/ScrollTrigger')]);
  gsap.registerPlugin(ScrollTrigger);
  return ScrollTrigger.create(config);
}

/** One native document-scroll trigger, with no timeline, scrub tween or second spacer. */
export function createBrowserScrollAdapter({
  stage, controller, getDistance, environment, documentPort, createTrigger = createGSAPTrigger,
}: BrowserScrollOptions) {
  let trigger: RouteTriggerPort | null = null;
  let detachDocument: (() => void) | null = null;
  let activation: Promise<void> | null = null;
  let disposed = false;
  let suspended = false;
  let refreshPending = false;

  function boundsProgress(y: number, current: RouteTriggerPort): number {
    const span = current.end - current.start;
    if (!Number.isFinite(span) || span <= 0) throw new RangeError('Habitat tour scroll bounds must increase.');
    return Math.max(0, Math.min(1, (y - current.start) / span));
  }

  function synchronize() {
    if (!disposed && !suspended && trigger) {
      controller.setProgress(boundsProgress((environment?.window ?? window).scrollY, trigger));
    }
  }

  function distance() {
    const value = getDistance();
    if (!Number.isFinite(value) || value <= 0) throw new RangeError('Habitat tour distance must be positive.');
    return `+=${value}`;
  }

  return {
    activate(): Promise<void> {
      if (disposed || trigger) return Promise.resolve();
      if (activation) return activation;
      const browser = environment ?? { window, document };
      activation = (async () => {
        const created = await createTrigger({
          trigger: stage,
          pin: stage,
          pinSpacing: true,
          start: 'top top',
          end: distance,
          onUpdate: synchronize,
          onRefresh: synchronize,
        });
        if (disposed) {
          created.kill(true);
          return;
        }
        trigger = created;
        try {
          // Source: https://gsap.com/docs/v3/Plugins/ScrollTrigger/disable()/
          // disable(false) retains the current pin while stopping trigger updates.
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
                  // Both flags must be false: retain progress and defer measurement until requested.
                  current.enable(false, false);
                  if (refreshPending) {
                    refreshPending = false;
                    current.refresh();
                  }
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
          synchronize();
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
      if (suspended) {
        refreshPending = true;
        return;
      }
      trigger.refresh();
      synchronize();
    },

    dispose() {
      if (disposed) return;
      disposed = true;
      detachDocument?.();
      detachDocument = null;
      trigger?.kill(true);
      trigger = null;
    },
  };
}
