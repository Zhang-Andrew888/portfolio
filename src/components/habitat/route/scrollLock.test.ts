import { describe, expect, it, vi } from 'vitest';
import { createRouteController } from './controller';
import { createBrowserDocumentPort } from './scrollLock';

function browser() {
  const attributes = new Map<string, string>();
  const listeners = new Set<EventListener>();
  const listenerTypes: string[] = [];
  let x = 37;
  let y = 418;
  let stylesBeforeFailure = -1;
  let rejectReset = false;

  function element(initial: string, clientWidth?: number) {
    let styleText: string | null = initial;
    return {
      clientWidth,
      getAttribute: (name: string) => name === 'style' ? styleText : null,
      setAttribute: (name: string, value: string) => {
        if (stylesBeforeFailure === 0) {
          stylesBeforeFailure = -1;
          throw new Error('style unavailable');
        }
        if (name === 'style') styleText = value;
      },
      removeAttribute: (name: string) => {
        if (name === 'style') styleText = null;
      },
      style: new Proxy({} as CSSStyleDeclaration, {
        set: (_target, key, value: string) => {
          if (stylesBeforeFailure === 0) {
            stylesBeforeFailure = -1;
            throw new Error('style unavailable');
          }
          if (stylesBeforeFailure > 0) stylesBeforeFailure -= 1;
          attributes.set(String(key), value);
          styleText = `${styleText ?? ''};${String(key)}:${value}`;
          return true;
        },
        get: (_target, key) => attributes.get(String(key)) ?? '',
      }),
    };
  }
  const root = element('overflow: scroll; padding-right: 7px; color: red', 1180);
  const body = element('position: relative; top: 3px; left: 4px; width: 75%; color: blue');
  const windowPort = {
    get scrollX() { return x; },
    get scrollY() { return y; },
    innerWidth: 1200,
    scrollTo: vi.fn((nextX: number, nextY: number) => {
      if (rejectReset && nextX === 37 && nextY === 418) {
        for (const listener of [...listeners]) listener(new Event('scroll'));
        return;
      }
      x = nextX;
      y = nextY;
      for (const listener of [...listeners]) listener(new Event('scroll'));
    }),
    addEventListener: (name: string, listener: EventListener) => {
      listenerTypes.push(name);
      listeners.add(listener);
    },
    removeEventListener: (_name: string, listener: EventListener) => listeners.delete(listener),
    getComputedStyle: () => ({ paddingRight: '7px' }),
  };
  const documentPort = { documentElement: root, body };
  return {
    environment: { window: windowPort as unknown as Window, document: documentPort as unknown as Document },
    root, body, windowPort,
    get position() { return [x, y]; },
    get listenerCount() { return listeners.size; },
    get listenerTypes() { return listenerTypes; },
    failAfterOneStyle() { stylesBeforeFailure = 1; },
    preventReset() { rejectReset = true; },
  };
}

describe('document lock for the Habitat route', () => {
  it('preserves scrollbar space and restores both axes and exact prior inline styles', () => {
    const visit = browser();
    const before = [visit.root.getAttribute('style'), visit.body.getAttribute('style')];
    const lock = createBrowserDocumentPort(visit.environment).lock();
    expect(visit.root.style.overflow).toBe('hidden');
    expect(visit.root.style.paddingRight).toBe('calc(7px + 20px)');
    expect(visit.body.style.position).toBe('fixed');
    expect(visit.body.style.top).toBe('-418px');
    expect(visit.body.style.left).toBe('-37px');
    expect(visit.body.style.width).toBe('calc(100% - 20px)');
    visit.windowPort.scrollTo(125, 950);
    expect(visit.position).toEqual([37, 418]);
    lock.restore();
    lock.restore();
    lock.resume();
    expect(visit.position).toEqual([37, 418]);
    expect([visit.root.getAttribute('style'), visit.body.getAttribute('style')]).toEqual(before);
    expect(visit.listenerCount).toBe(0);
    visit.windowPort.scrollTo(125, 950);
    expect(visit.position).toEqual([125, 950]);
  });

  it('restores absent inline styles without leaving an empty style attribute', () => {
    const visit = browser();
    visit.root.removeAttribute('style');
    visit.body.removeAttribute('style');
    const lock = createBrowserDocumentPort(visit.environment).lock();
    lock.restore();
    expect(visit.root.getAttribute('style')).toBeNull();
    expect(visit.body.getAttribute('style')).toBeNull();
  });

  it('blocks document movement without intercepting panel input or focus events', () => {
    const visit = browser();
    const lock = createBrowserDocumentPort(visit.environment).lock();
    expect(visit.listenerTypes).toEqual(['scroll']);
    visit.windowPort.scrollTo(37, 500);
    expect(visit.position).toEqual([37, 418]);
    lock.restore();
  });

  it('does not recurse if the browser temporarily refuses a scroll correction', () => {
    const visit = browser();
    const lock = createBrowserDocumentPort(visit.environment).lock();
    visit.preventReset();
    expect(() => visit.windowPort.scrollTo(120, 600)).not.toThrow();
    expect(visit.position).toEqual([120, 600]);
    lock.restore();
    expect(visit.listenerCount).toBe(0);
  });

  it('uses the controller’s first acquisition for nested holds and releases it on disposal', () => {
    const visit = browser();
    const controller = createRouteController();
    controller.attachDocument(createBrowserDocumentPort(visit.environment));
    controller.setMode('guided');
    const first = controller.controls.hold();
    const second = controller.controls.hold();
    expect(visit.listenerCount).toBe(1);
    first();
    first();
    expect(visit.listenerCount).toBe(1);
    controller.dispose();
    second();
    expect(visit.listenerCount).toBe(0);
    expect(visit.position).toEqual([37, 418]);
  });

  it('rolls back after a partial acquisition failure and leaves the controller inactive', () => {
    const visit = browser();
    const before = [visit.root.getAttribute('style'), visit.body.getAttribute('style')];
    const fault = vi.fn();
    const controller = createRouteController({ onFault: fault });
    controller.attachDocument(createBrowserDocumentPort(visit.environment));
    controller.setMode('guided');
    visit.failAfterOneStyle();
    const release = controller.controls.hold();
    release();
    controller.dispose();
    expect(fault).toHaveBeenCalledOnce();
    expect(visit.listenerCount).toBe(0);
    expect(visit.position).toEqual([37, 418]);
    expect([visit.root.getAttribute('style'), visit.body.getAttribute('style')]).toEqual(before);
  });
});

it('discards repeated programmatic and inertia scroll attempts across public overlapping holds', () => {
  const visit = browser();
  const controller = createRouteController();
  controller.attachDocument(createBrowserDocumentPort(visit.environment));
  controller.setMode('guided');
  controller.setProgress(0.173);
  const savedPosition = visit.position;
  const savedProgress = controller.controls.getSnapshot().progress;
  const first = controller.controls.hold();
  const second = controller.controls.hold();
  for (const delta of [120, 85, 40, 15, 2]) {
    visit.windowPort.scrollTo(37, 418 + delta);
    controller.setProgress(0.9);
    expect(visit.position).toEqual(savedPosition);
  }
  first();
  first();
  expect(controller.controls.getSnapshot().isHeld).toBe(true);
  second();
  expect(controller.controls.getSnapshot().isHeld).toBe(false);
  expect(Math.abs(visit.position[1] - savedPosition[1])).toBeLessThanOrEqual(1);
  expect(Math.abs(controller.controls.getSnapshot().progress - savedProgress)).toBeLessThanOrEqual(0.0001);
  expect(visit.listenerCount).toBe(0);
  controller.dispose();
  second();
});
