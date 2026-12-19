import { describe, expect, it, vi } from 'vitest';
import { createRouteController } from './controller';
import { createBrowserScrollAdapter, type RouteTriggerConfig, type RouteTriggerPort } from './scroll';

function visit(getDistance: () => number = () => 900) {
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
  const calls: string[] = [];
  let config: RouteTriggerConfig | undefined;
  const windowPort = {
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
      config?.end();
      start = nextStart;
      end = nextEnd;
      spacerCount = 1;
      config?.onRefresh();
    },
    update() { if (enabled) config?.onUpdate(); },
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
  const stage = {} as HTMLElement;
  const adapter = createBrowserScrollAdapter({
    stage,
    controller,
    getDistance,
    environment: { window: windowPort as unknown as Window, document: {} as Document },
    documentPort,
    createTrigger: (settings) => {
      config = settings;
      enabled = true;
      spacerCount = 1;
      listenerCount = 1;
      return trigger;
    },
  });
  return {
    adapter, controller, stage, trigger, documentPort, calls, windowPort,
    get settings() { return config!; },
    get position() { return y; },
    get spacerCount() { return spacerCount; },
    get listenerCount() { return listenerCount; },
    scrollTo(nextY: number) { y = nextY; trigger.update(); },
    changeBounds(newStart: number, newEnd: number) { nextStart = newStart; nextEnd = newEnd; },
    globalRevert() { spacerCount = 0; },
  };
}

describe('Habitat native-scroll adapter', () => {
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

  it('refreshes only its own bounds and recomputes from the actual document position', async () => {
    const habitat = visit();
    await habitat.adapter.activate();
    habitat.changeBounds(100, 2100);
    habitat.adapter.refresh();
    expect(habitat.controller.controls.getSnapshot().progress).toBe(0.07);
    expect(habitat.calls).toEqual(['refresh']);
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

  it('cleans up a trigger that arrives after disposal without attaching document ownership', async () => {
    const habitat = visit();
    let finish!: (trigger: RouteTriggerPort) => void;
    const pending = new Promise<RouteTriggerPort>((resolve) => { finish = resolve; });
    const adapter = createBrowserScrollAdapter({
      stage: habitat.stage,
      controller: habitat.controller,
      getDistance: () => 900,
      environment: { window: habitat.windowPort as unknown as Window, document: {} as Document },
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
