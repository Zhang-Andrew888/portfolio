import { describe, expect, it, vi } from 'vitest';
import { createRouteController } from './controller';
import { canActivateRoute, createBrowserScrollAdapter, type RouteTriggerConfig, type RouteTriggerPort } from './scroll';

const loading = vi.hoisted(() => {
  let finish!: () => void;
  const ready = new Promise<void>((resolve) => { finish = resolve; });
  return { ready, finish: () => finish(), create: vi.fn() };
});
vi.mock('gsap', () => ({ gsap: { registerPlugin() {} } }));
vi.mock('gsap/ScrollTrigger', async () => {
  await loading.ready;
  return { ScrollTrigger: { create: loading.create } };
});

function visit(getDistance: () => number = () => 900, phone = false, flowChange = 0) {
  const controller = createRouteController();
  controller.setMode('guided');
  let y = 240;
  let start = 200;
  let end = 1200;
  let nextStart = start;
  let nextEnd = end;
  let spacerCount = 0;
  let listenerCount = 0;
  let enabled = false;
  let anchorY = 1500;
  let readingAnchor = false;
  let lastProgress = 0;
  const scrollListeners = new Set<() => void>();
  const resizeListeners = new Set<() => void>();
  const calls: string[] = [];
  let config: RouteTriggerConfig | undefined;
  let onKill = () => {};
  const windowPort = {
    addEventListener: (event: string, listener: () => void) => (event === 'resize' ? resizeListeners : scrollListeners).add(listener),
    removeEventListener: (event: string, listener: () => void) => (event === 'resize' ? resizeListeners : scrollListeners).delete(listener),
    innerWidth: 390,
    innerHeight: 844,
    matchMedia: () => ({ matches: phone }),
    get scrollY() { return y; },
    get scrollX() { return 0; },
    scrollTo: vi.fn((_x: number, nextY: number) => {
      calls.push(`scroll:${nextY}`);
      y = nextY;
    }),
  };
  const trigger: RouteTriggerPort = {
    get start() { return start; },
    get end() { return end; },
    refresh() {
      calls.push('refresh');
      if (!enabled) return;
      config?.onRefreshInit();
      config?.end();
      start = nextStart;
      end = nextEnd;
      spacerCount = 1;
      config?.onRefresh();
    },
    update() {
      const progress = Math.max(0, Math.min(1, (y - start) / (end - start)));
      if (enabled && progress !== lastProgress) {
        lastProgress = progress;
        config?.onUpdate();
      }
    },
    disable(revert) {
      calls.push(`disable:${revert}`);
      enabled = false;
      listenerCount = 0;
    },
    enable(reset, refresh) {
      calls.push(`enable:${reset}:${refresh}`);
      enabled = true;
      listenerCount = 1;
    },
    kill(revert) {
      calls.push(`kill:${revert}`);
      enabled = false;
      listenerCount = 0;
      spacerCount = 0;
      onKill();
    },
  };
  const documentPort = {
    lock: vi.fn(() => {
      const savedY = y;
      return {
        restore: () => { calls.push('restore'); y = savedY; },
        resume: () => { calls.push('document-resume'); },
      };
    }),
  };
  const body = {} as HTMLElement;
  const focus = { activeElement: body, body };
  const skipLink = { focus: () => { focus.activeElement = skipLink; } } as unknown as HTMLElement;
  const stage = {
    getBoundingClientRect: () => ({ top: 240 - y, bottom: 740 - y }),
    contains: (element: Element) => element === stage || element === skipLink,
  } as unknown as HTMLElement;
  const adapter = createBrowserScrollAdapter({
    stage,
    controller,
    getDistance,
    environment: { window: windowPort as unknown as Window, document: {
      get activeElement() { return focus.activeElement; },
      body,
      elementFromPoint: (_x: number, sampleY: number) => sampleY === 1 ? {
        isConnected: true,
        getBoundingClientRect: () => ({ top: 0 }),
      } : readingAnchor ? {
        isConnected: true,
        getBoundingClientRect: () => ({ top: anchorY - y }),
      } : null,
    } as unknown as Document },
    documentPort,
    onDeactivate: () => { anchorY -= flowChange; },
    createTrigger: (settings) => {
      config = settings;
      lastProgress = Math.max(0, Math.min(1, (y - start) / (end - start)));
      enabled = true;
      spacerCount = 1;
      listenerCount = 1;
      return trigger;
    },
  });
  return {
    adapter, controller, stage, trigger, documentPort, calls, windowPort, focus, skipLink,
    onKill(action: () => void) { onKill = action; },
    get settings() { return config!; },
    get position() { return y; },
    get spacerCount() { return spacerCount; },
    get listenerCount() { return listenerCount; },
    get scrollListenerCount() { return scrollListeners.size; },
    scrollTo(nextY: number) { y = nextY; trigger.update(); for (const listener of scrollListeners) listener(); },
    changeBounds(newStart: number, newEnd: number) { nextStart = newStart; nextEnd = newEnd; },
    globalRevert() { spacerCount = 0; },
    refreshAt(nextY: number) { y = nextY; trigger.refresh(); },
    resizeAt(nextY: number) { y = nextY; for (const listener of resizeListeners) listener(); },
    anchorAt(nextY: number) { readingAnchor = true; anchorY = nextY; },
  };
}

describe('Habitat native-scroll adapter', () => {
  it.each(['scroll', 'focus'])('rechecks native %s after delayed GSAP loading before inserting tour spacing', async (navigation) => {
    const habitat = visit();
    const adapter = createBrowserScrollAdapter({
      stage: habitat.stage,
      controller: habitat.controller,
      getDistance: () => 900,
      environment: { window: habitat.windowPort as unknown as Window, document: habitat.focus as unknown as Document },
      documentPort: habitat.documentPort,
    });
    const activation = adapter.activate();
    if (navigation === 'scroll') habitat.scrollTo(1500);
    else habitat.focus.activeElement = {} as HTMLElement;
    loading.finish();
    await expect(activation).resolves.toBe(false);
    expect(loading.create).not.toHaveBeenCalled();
    expect(habitat.position).toBe(navigation === 'scroll' ? 1500 : 240);
    expect(habitat.spacerCount).toBe(0);
    adapter.dispose();
    habitat.adapter.dispose();
  });

  it.each(['inactive', 'guided'] as const)('defers late startup in %s until the Visitor returns', async (mode) => {
    const habitat = visit();
    habitat.controller.setMode(mode);
    habitat.scrollTo(1500);
    await expect(habitat.adapter.activate()).resolves.toBe(false);
    expect(habitat.spacerCount).toBe(0);
    expect(habitat.position).toBe(1500);
    habitat.scrollTo(200);
    await expect(habitat.adapter.activate()).resolves.toBe(true);
    expect(habitat.position).toBe(200);
    habitat.adapter.dispose();
  });

  it('defers startup while keyboard focus is in another Section', async () => {
    const habitat = visit();
    const sectionLink = {} as HTMLElement;
    habitat.focus.activeElement = sectionLink;
    await expect(habitat.adapter.activate()).resolves.toBe(false);
    expect(habitat.spacerCount).toBe(0);
    expect(habitat.focus.activeElement).toBe(sectionLink);
    habitat.adapter.dispose();
  });

  it('removes tour spacing on live reduction and freezes the current view', async () => {
    const habitat = visit();
    await habitat.adapter.activate();
    habitat.scrollTo(720);
    habitat.controller.setMode('reduced-motion');
    expect(habitat.spacerCount).toBe(0);
    habitat.scrollTo(1000);
    expect(habitat.controller.controls.getSnapshot().progress).toBe(0.52);
    habitat.adapter.dispose();
  });

  it('retains skip-link focus when removing the pin moves its DOM subtree', async () => {
    const habitat = visit();
    await habitat.adapter.activate();
    habitat.focus.activeElement = habitat.skipLink;
    habitat.onKill(() => { habitat.focus.activeElement = habitat.focus.body; });
    habitat.controller.setMode('reduced-motion');
    expect(habitat.focus.activeElement).toBe(habitat.skipLink);
    expect(habitat.spacerCount).toBe(0);
    habitat.adapter.dispose();
  });

  it('retains the pin through nested holds until the final reduced-motion release', async () => {
    const habitat = visit();
    await habitat.adapter.activate();
    habitat.scrollTo(720);
    const first = habitat.controller.controls.hold();
    const last = habitat.controller.controls.hold();
    habitat.controller.setMode('reduced-motion');
    first();
    expect(habitat.spacerCount).toBe(1);
    last();
    expect(habitat.spacerCount).toBe(0);
    expect(habitat.controller.controls.getSnapshot()).toMatchObject({ progress: 0.52, isHeld: false });
    habitat.adapter.dispose();
  });

  it('preserves the visible HTML offset when reduction removes pin and stage height', async () => {
    const habitat = visit(() => 900, false, 1300);
    await habitat.adapter.activate();
    habitat.anchorAt(4530);
    habitat.scrollTo(4500);
    habitat.controller.setMode('reduced-motion');
    expect(habitat.position).toBe(3200);
    expect(habitat.controller.controls.getSnapshot().progress).toBe(1);
    expect(habitat.spacerCount).toBe(0);
    habitat.controller.controls.hold()();
    expect(habitat.position).toBe(3200);
    habitat.adapter.dispose();
  });

  it.each([0, 0.52])('defers reactivation after scrolling during reduced motion at progress %s', async (point) => {
    const habitat = visit();
    await habitat.adapter.activate();
    habitat.scrollTo(200 + point * 1000);
    habitat.controller.setProgress(point);
    habitat.controller.setMode('reduced-motion');
    // HTML is visible while a sliver of the static Habitat remains in view.
    habitat.scrollTo(650);
    await habitat.adapter.activate();
    expect(habitat.position).toBe(650);
    expect(habitat.spacerCount).toBe(0);
    expect(habitat.controller.controls.getSnapshot().progress).toBe(point);
    habitat.scrollTo(1500);
    habitat.scrollTo(650);
    await habitat.adapter.activate();
    expect(habitat.position).toBe(650);
    expect(habitat.spacerCount).toBe(0);
    habitat.adapter.dispose();
  });

  it('keeps initial reduced-motion HTML access when motion is allowed with only the Habitat edge visible', async () => {
    const habitat = visit();
    habitat.controller.setMode('reduced-motion');
    habitat.scrollTo(650);
    await habitat.adapter.activate();
    expect(habitat.position).toBe(650);
    expect(habitat.spacerCount).toBe(0);
    expect(canActivateRoute(habitat.stage, habitat.focus)).toBe(false);
    habitat.adapter.dispose();
  });

  it('keeps focus on a sibling Section link when motion is allowed at the tour start', async () => {
    const habitat = visit();
    await habitat.adapter.activate();
    habitat.controller.setMode('reduced-motion');
    habitat.scrollTo(200);
    const sectionLink = {} as HTMLElement;
    habitat.focus.activeElement = sectionLink;
    expect(canActivateRoute(habitat.stage, habitat.focus)).toBe(false);
    await habitat.adapter.activate();
    expect(habitat.position).toBe(200);
    expect(habitat.spacerCount).toBe(0);
    expect(habitat.focus.activeElement).toBe(sectionLink);
    habitat.adapter.dispose();
  });

  it('reports deferred activation during a reduced-motion hold and retries after release', async () => {
    const habitat = visit();
    habitat.controller.setMode('reduced-motion');
    habitat.scrollTo(200);
    const release = habitat.controller.controls.hold();
    const activate = async () => {
      if (await habitat.adapter.activate()) habitat.controller.setMode('guided');
    };
    await expect(habitat.adapter.activate()).resolves.toBe(false);
    await activate();
    expect(habitat.spacerCount).toBe(0);
    expect(habitat.controller.controls.getSnapshot()).toMatchObject({ mode: 'reduced-motion', isHeld: true });
    expect(habitat.calls).not.toContain('restore');
    release();
    expect(habitat.controller.controls.getSnapshot().mode).toBe('reduced-motion');
    await activate();
    expect(habitat.spacerCount).toBe(1);
    expect(habitat.controller.controls.getSnapshot()).toMatchObject({ mode: 'guided', isHeld: false, progress: 0 });
    habitat.scrollTo(700);
    expect(habitat.controller.controls.getSnapshot().progress).toBe(0.5);
    habitat.adapter.dispose();
  });

  it('retains a reduced-motion hold acquired while trigger creation is pending', async () => {
    const habitat = visit();
    habitat.controller.setMode('reduced-motion');
    habitat.scrollTo(200);
    let finish!: (trigger: RouteTriggerPort) => void;
    const pending = new Promise<RouteTriggerPort>((resolve) => { finish = resolve; });
    const adapter = createBrowserScrollAdapter({
      stage: habitat.stage,
      controller: habitat.controller,
      getDistance: () => 900,
      environment: { window: habitat.windowPort as unknown as Window, document: habitat.focus as unknown as Document },
      documentPort: habitat.documentPort,
      createTrigger: () => pending,
    });
    const activation = adapter.activate();
    const release = habitat.controller.controls.hold();
    finish(habitat.trigger);
    await expect(activation).resolves.toBe(false);
    expect(habitat.controller.controls.getSnapshot()).toMatchObject({ mode: 'reduced-motion', isHeld: true });
    expect(habitat.calls).not.toContain('restore');
    release();
    expect(habitat.calls.filter((call) => call === 'restore')).toHaveLength(1);
    await expect(adapter.activate()).resolves.toBe(true);
    habitat.controller.setMode('guided');
    expect(habitat.controller.controls.getSnapshot()).toMatchObject({ mode: 'guided', isHeld: false });
    adapter.dispose();
    habitat.adapter.dispose();
  });

  it('re-arms after returning to the tour start without scrolling or autoplay', async () => {
    const habitat = visit();
    await habitat.adapter.activate();
    habitat.scrollTo(720);
    habitat.controller.setMode('reduced-motion');
    habitat.scrollTo(200);
    await habitat.adapter.activate();
    habitat.controller.setMode('guided');
    expect(habitat.position).toBe(200);
    expect(habitat.spacerCount).toBe(1);
    expect(habitat.controller.controls.getSnapshot().progress).toBe(0);
    habitat.scrollTo(720);
    expect(habitat.controller.controls.getSnapshot().progress).toBe(0.52);
    habitat.adapter.dispose();
  });

  it('keeps the document position through a hold immediately after reactivation', async () => {
    const habitat = visit();
    await habitat.adapter.activate();
    habitat.scrollTo(720);
    habitat.controller.setMode('reduced-motion');
    habitat.scrollTo(200);
    await habitat.adapter.activate();
    habitat.controller.setMode('guided');
    const release = habitat.controller.controls.hold();
    release();
    expect(habitat.position).toBe(200);
    expect(habitat.controller.controls.getSnapshot()).toMatchObject({ progress: 0, isHeld: false });
    habitat.scrollTo(210);
    expect(habitat.controller.controls.getSnapshot().progress).toBe(0.01);
    habitat.adapter.dispose();
  });

  it('creates one stage pin and maps document position to clamped, reversible progress', async () => {
    const habitat = visit();
    await habitat.adapter.activate();
    await habitat.adapter.activate();
    expect(habitat.settings).toMatchObject({
      trigger: habitat.stage, pin: habitat.stage, pinSpacing: true, start: 'top top',
    });
    expect(habitat.settings.end()).toBe('+=900');
    expect(habitat.spacerCount).toBe(1);
    expect(habitat.controller.controls.getSnapshot().progress).toBe(0.04);
    habitat.scrollTo(700);
    expect(habitat.controller.controls.getSnapshot().progress).toBe(0.5);
    habitat.scrollTo(1200);
    expect(habitat.controller.controls.getSnapshot().progress).toBe(1);
    habitat.scrollTo(50);
    expect(habitat.controller.controls.getSnapshot().progress).toBe(0);
    habitat.adapter.dispose();
  });

  it('preserves the logical point when refreshing tour bounds', async () => {
    const habitat = visit();
    await habitat.adapter.activate();
    habitat.changeBounds(100, 2100);
    habitat.adapter.refresh();
    expect(habitat.controller.controls.getSnapshot().progress).toBe(0.04);
    expect(habitat.position).toBe(180);
    habitat.adapter.dispose();
  });

  it.each([0.14, 0.52])('preserves progress %s across a real resize', async (progress) => {
    const habitat = visit();
    await habitat.adapter.activate();
    habitat.scrollTo(200 + progress * 1000);
    habitat.changeBounds(300, 2300);
    habitat.trigger.refresh();
    expect(habitat.position).toBeCloseTo(300 + progress * 2000);
    expect(habitat.controller.controls.getSnapshot().progress).toBeCloseTo(progress);
    habitat.adapter.dispose();
  });

  it('keeps the HTML reading offset after the tour instead of pulling the Visitor back', async () => {
    const habitat = visit();
    await habitat.adapter.activate();
    habitat.scrollTo(1500);
    habitat.changeBounds(300, 2300);
    habitat.adapter.refresh();
    expect(habitat.position).toBe(2600);
    habitat.adapter.dispose();
  });

  it('preserves the visible HTML anchor when resizing also changes content height', async () => {
    const habitat = visit();
    await habitat.adapter.activate();
    habitat.anchorAt(1530);
    habitat.scrollTo(1500);
    habitat.changeBounds(300, 2300);
    habitat.anchorAt(3040);
    habitat.adapter.refresh();
    expect(habitat.position).toBe(3010);
    habitat.adapter.dispose();
  });

  it('keeps a deeper HTML reading position after progress has stopped changing', async () => {
    const habitat = visit();
    await habitat.adapter.activate();
    habitat.anchorAt(1530);
    habitat.scrollTo(1500);
    habitat.scrollTo(4500);
    habitat.anchorAt(2630);
    habitat.changeBounds(300, 2300);
    habitat.adapter.refresh();
    expect(habitat.position).toBe(5600);
    expect(habitat.controller.controls.getSnapshot().progress).toBe(1);
    habitat.adapter.dispose();
    expect(habitat.scrollListenerCount).toBe(0);
  });

  it('retains the deeper HTML anchor when browser resize anchoring crosses the old tour bounds', async () => {
    const habitat = visit();
    await habitat.adapter.activate();
    habitat.anchorAt(1530);
    habitat.scrollTo(4500);
    habitat.anchorAt(2630);
    habitat.changeBounds(300, 2300);
    habitat.resizeAt(1000);
    expect(habitat.position).toBe(5600);
    habitat.adapter.dispose();
  });

  it('keeps the HTML anchor when GSAP reverts the pin before an orientation refresh begins', async () => {
    const habitat = visit();
    await habitat.adapter.activate();
    habitat.anchorAt(1530);
    habitat.scrollTo(4500);
    habitat.anchorAt(2630);
    habitat.changeBounds(300, 2300);
    habitat.refreshAt(1000);
    expect(habitat.position).toBe(5600);
    habitat.adapter.dispose();
  });

  it('holds a mid-route position without reverting its pin, then resumes without resetting progress', async () => {
    const habitat = visit();
    await habitat.adapter.activate();
    habitat.scrollTo(700);
    const release = habitat.controller.controls.hold();
    expect(habitat.calls).toContain('disable:false');
    expect(habitat.spacerCount).toBe(1);
    habitat.scrollTo(1050);
    expect(habitat.controller.controls.getSnapshot().progress).toBe(0.5);
    habitat.adapter.refresh();
    expect(habitat.calls).not.toContain('refresh');
    release();
    expect(habitat.position).toBe(700);
    expect(habitat.controller.controls.getSnapshot()).toMatchObject({ progress: 0.5, isHeld: false });
    expect(habitat.calls).toContain('enable:false:false');
    expect(habitat.calls.indexOf('restore')).toBeLessThan(habitat.calls.indexOf('enable:false:false'));
    habitat.scrollTo(800);
    expect(habitat.controller.controls.getSnapshot().progress).toBe(0.6);
    habitat.adapter.dispose();
  });

  it('restores logical progress against new bounds after a deferred refresh', async () => {
    const habitat = visit();
    await habitat.adapter.activate();
    habitat.scrollTo(700);
    const release = habitat.controller.controls.hold();
    habitat.changeBounds(300, 2300);
    habitat.adapter.refresh();
    release();
    expect(habitat.position).toBe(1300);
    expect(habitat.controller.controls.getSnapshot().progress).toBe(0.5);
    expect(habitat.calls).toEqual([
      'disable:false', 'restore', 'enable:false:false', 'refresh', 'scroll:1300',
    ]);
    habitat.adapter.dispose();
  });

  it('re-pins after a global refresh reverted the disabled trigger during a hold', async () => {
    const habitat = visit();
    await habitat.adapter.activate();
    habitat.scrollTo(700);
    const release = habitat.controller.controls.hold();
    habitat.globalRevert();
    habitat.changeBounds(300, 2300);
    expect(habitat.spacerCount).toBe(0);
    release();
    expect(habitat.spacerCount).toBe(1);
    expect(habitat.position).toBe(1300);
    expect(habitat.controller.controls.getSnapshot().progress).toBe(0.5);
    expect(habitat.calls).toEqual([
      'disable:false', 'restore', 'enable:false:false', 'refresh', 'scroll:1300',
    ]);
    habitat.adapter.dispose();
  });

  it('keeps callbacks safe if the host supplies an invalid distance during refresh', async () => {
    let distance = 900;
    const habitat = visit(() => distance);
    await habitat.adapter.activate();
    distance = Number.NaN;
    expect(() => habitat.adapter.refresh()).not.toThrow();
    expect(habitat.settings.end()).toBe('+=900');
    habitat.scrollTo(700);
    expect(habitat.controller.controls.getSnapshot().progress).toBe(0.5);
    habitat.adapter.dispose();
  });

  it('reframes phone toolbar changes without changing the tour span, then measures orientation', async () => {
    const distance = vi.fn(() => habitat.windowPort.innerHeight * 5);
    const habitat = visit(distance, true);
    await habitat.adapter.activate();
    expect(habitat.settings.end()).toBe('+=4220');
    habitat.scrollTo(720);
    for (const height of [780, 810, 844]) {
      habitat.windowPort.innerHeight = height;
      habitat.trigger.refresh();
      expect(habitat.settings.end()).toBe('+=4220');
      expect(habitat.position).toBe(720);
      expect(habitat.controller.controls.getSnapshot().progress).toBe(0.52);
    }
    expect(distance).toHaveBeenCalledOnce();
    const release = habitat.controller.controls.hold();
    habitat.windowPort.innerWidth = 844;
    habitat.windowPort.innerHeight = 390;
    habitat.changeBounds(300, 2250);
    release();
    expect(habitat.settings.end()).toBe('+=1950');
    expect(habitat.position).toBe(1314);
    expect(habitat.controller.controls.getSnapshot().progress).toBe(0.52);
    habitat.adapter.dispose();
  });

  it('leaves HTML above the tour at its document position', async () => {
    const habitat = visit();
    await habitat.adapter.activate();
    habitat.scrollTo(80);
    habitat.changeBounds(300, 2300);
    habitat.adapter.refresh();
    expect(habitat.position).toBe(80);
    habitat.adapter.dispose();
  });

  it('rejects invalid initial distance before creating a pin', async () => {
    const habitat = visit(() => Number.NaN);
    await expect(habitat.adapter.activate()).rejects.toThrow(RangeError);
    expect(habitat.spacerCount).toBe(0);
    habitat.adapter.dispose();
  });

  it('does not throw from a trigger callback if its measured bounds become invalid', async () => {
    const habitat = visit();
    await habitat.adapter.activate();
    habitat.changeBounds(300, 300);
    expect(() => habitat.adapter.refresh()).not.toThrow();
    expect(habitat.controller.controls.getSnapshot().progress).toBe(0.04);
    habitat.adapter.dispose();
  });

  it('removes only its own pin and listeners, even when disposed during a hold', async () => {
    const habitat = visit();
    await habitat.adapter.activate();
    const release = habitat.controller.controls.hold();
    habitat.adapter.dispose();
    release();
    habitat.adapter.dispose();
    expect(habitat.spacerCount).toBe(0);
    expect(habitat.listenerCount).toBe(0);
    expect(habitat.calls.filter((call) => call === 'kill:true')).toHaveLength(1);
    expect(habitat.documentPort.lock).toHaveBeenCalledOnce();
    habitat.scrollTo(1200);
    expect(habitat.controller.controls.getSnapshot().progress).not.toBe(1);
  });

  it('keeps the visible HTML anchor when disposal removes the tour span below the tour', async () => {
    const habitat = visit(() => 900, false, 1300);
    await habitat.adapter.activate();
    habitat.anchorAt(4530);
    habitat.scrollTo(4500);
    habitat.adapter.dispose();
    expect(habitat.position).toBe(3200);
    expect(habitat.spacerCount).toBe(0);
    expect(habitat.listenerCount).toBe(0);
    expect(habitat.scrollListenerCount).toBe(0);
  });

  it('leaves the reader at the static Habitat, not an obsolete coordinate, when disposed mid-tour', async () => {
    const habitat = visit();
    await habitat.adapter.activate();
    habitat.scrollTo(720);
    habitat.adapter.dispose();
    expect(habitat.position).toBe(200);
    expect(habitat.spacerCount).toBe(0);
  });

  it('restores the document before measuring the reading position when disposed during a hold', async () => {
    const habitat = visit(() => 900, false, 1300);
    await habitat.adapter.activate();
    habitat.anchorAt(4530);
    habitat.scrollTo(4500);
    const release = habitat.controller.controls.hold();
    // A locked document reports no scroll position until its lock is restored.
    habitat.windowPort.scrollTo(0, 0);
    habitat.adapter.dispose();
    expect(habitat.calls.indexOf('restore')).toBeGreaterThan(-1);
    expect(habitat.calls.indexOf('restore')).toBeLessThan(habitat.calls.indexOf('kill:true'));
    expect(habitat.position).toBe(3200);
    expect(habitat.spacerCount).toBe(0);
    release();
    expect(habitat.documentPort.lock).toHaveBeenCalledOnce();
    expect(habitat.calls.filter((call) => call === 'document-resume')).toHaveLength(0);
    expect(habitat.calls.filter((call) => call.startsWith('enable'))).toHaveLength(0);
  });

  it('keeps focus on the skip link when disposal moves the pinned subtree', async () => {
    const habitat = visit();
    await habitat.adapter.activate();
    habitat.focus.activeElement = habitat.skipLink;
    habitat.onKill(() => { habitat.focus.activeElement = habitat.focus.body; });
    habitat.adapter.dispose();
    expect(habitat.focus.activeElement).toBe(habitat.skipLink);
  });

  it('is inert after disposal: stale scroll, resize and mode callbacks do not move or revive the route', async () => {
    const habitat = visit();
    await habitat.adapter.activate();
    habitat.scrollTo(720);
    habitat.adapter.dispose();
    const calls = habitat.calls.length;
    habitat.controller.setMode('reduced-motion');
    habitat.controller.setMode('guided');
    habitat.resizeAt(300);
    habitat.settings.onRefresh();
    habitat.settings.onUpdate();
    habitat.adapter.refresh();
    await expect(habitat.adapter.activate()).resolves.toBe(false);
    expect(habitat.calls.slice(calls).filter((call) => /scroll|enable|refresh/.test(call))).toEqual([]);
    expect(habitat.documentPort.lock).toHaveBeenCalledTimes(0);
  });

  it('cleans up a trigger that arrives after disposal without attaching document ownership', async () => {
    const habitat = visit();
    let finish!: (trigger: RouteTriggerPort) => void;
    const pending = new Promise<RouteTriggerPort>((resolve) => { finish = resolve; });
    const adapter = createBrowserScrollAdapter({
      stage: habitat.stage,
      controller: habitat.controller,
      getDistance: () => 900,
      environment: { window: habitat.windowPort as unknown as Window, document: habitat.focus as unknown as Document },
      documentPort: habitat.documentPort,
      createTrigger: () => pending,
    });
    const activation = adapter.activate();
    adapter.dispose();
    finish(habitat.trigger);
    await activation;
    expect(habitat.calls).toContain('kill:true');
    expect(habitat.documentPort.lock).not.toHaveBeenCalled();
  });
});
