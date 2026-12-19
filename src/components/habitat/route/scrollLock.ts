import type { RouteDocumentLock, RouteDocumentPort } from './contracts';

/** Inject the browser boundary so the lock can be exercised without a renderer or browser globals. */
export interface ScrollLockEnvironment {
  readonly window: Window;
  readonly document: Document;
}

/**
 * Suspends document movement without cancelling input events: an inner scrolling panel, text input and focus
 * navigation can continue to use their normal browser behavior. Browser touch/pin compatibility is verified in GR06.
 */
export function createBrowserDocumentPort({ window: viewport, document }: ScrollLockEnvironment): RouteDocumentPort {
  return {
    lock(): RouteDocumentLock {
      const { documentElement: root, body } = document;
      const x = viewport.scrollX;
      const y = viewport.scrollY;
      const rootStyle = root.getAttribute('style');
      const bodyStyle = body.getAttribute('style');
      const gutter = Math.max(0, viewport.innerWidth - root.clientWidth);
      let restoring = false;
      let restored = false;
      let correcting = false;

      function restoreAttribute(element: HTMLElement, value: string | null) {
        if (value === null) element.removeAttribute('style');
        else element.setAttribute('style', value);
      }

      function resetScroll() {
        if (viewport.scrollX !== x || viewport.scrollY !== y) viewport.scrollTo(x, y);
      }

      function onScroll() {
        if (restoring || correcting) return;
        correcting = true;
        try {
          resetScroll();
        } finally {
          correcting = false;
        }
      }

      function restore() {
        if (restored) return;
        restored = true;
        restoring = true;
        viewport.removeEventListener('scroll', onScroll);
        try {
          restoreAttribute(body, bodyStyle);
        } finally {
          try {
            restoreAttribute(root, rootStyle);
          } finally {
            resetScroll();
          }
        }
      }

      try {
        viewport.addEventListener('scroll', onScroll, { passive: true });
        root.style.overflow = 'hidden';
        if (gutter > 0) root.style.paddingRight = `calc(${viewport.getComputedStyle(root).paddingRight} + ${gutter}px)`;
        body.style.position = 'fixed';
        body.style.top = `${-y}px`;
        body.style.left = `${-x}px`;
        body.style.width = `calc(100% - ${gutter}px)`;
      } catch (error) {
        try {
          restore();
        } catch {
          // Preserve the acquisition error; restore has already attempted both styles and the scroll coordinate.
        }
        throw error;
      }

      return { restore, resume() {} };
    },
  };
}
