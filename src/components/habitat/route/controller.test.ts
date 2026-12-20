import { describe, it, expect, vi } from 'vitest';
import type { RouteCameraPort, RouteDocumentPort, RouteMode } from './contracts';
import { ROUTE_DEFINITION, nearestStop } from './definition';
import { createRouteController } from './controller';
import { createGuidedRouteCameraPort } from './GuidedRouteCamera';
import { getHabitatLayout } from '../layout';
import { overviewPose } from '../framing';

it('claims the Habitat camera before a guided pose and redraws only when progress changes', () => {
  const events: string[] = [];
  const controller = createRouteController();
  const port = createGuidedRouteCameraPort({
    layout: getHabitatLayout(),
    viewport: () => ({ width: 1280, height: 800 }),
    claimCamera: () => { events.push('claim'); return () => events.push('release'); },
    applyPose: () => events.push('pose'),
  });
  controller.attachCamera(port);
  controller.setMode('guided');
  controller.setProgress(0.5);
  controller.setProgress(0.5);
  expect(events).toEqual(['claim', 'pose', 'pose']);
  port.dispose();
  expect(events.at(-1)).toBe('release');
  controller.dispose();
});

describe('the camera after a route-only failure', () => {
  function claimed() {
    const events: string[] = [];
    const poses: unknown[] = [];
    const layout = getHabitatLayout();
    const size = { width: 1280, height: 800 };
    const port = createGuidedRouteCameraPort({
      layout,
      viewport: () => size,
      claimCamera: () => { events.push('claim'); return () => events.push('release'); },
      applyPose: (pose) => { events.push('pose'); poses.push(pose); },
    });
    return { port, events, poses, layout, size };
  }

  it('shows the static overview before handing the camera back, once', () => {
    const { port, events, poses, layout, size } = claimed();
    port.apply(0.5);
    port.restoreOverview();
    port.restoreOverview();
    expect(events).toEqual(['claim', 'pose', 'pose', 'release']);
    expect(poses.at(-1)).toEqual(overviewPose(layout, size));
    port.dispose();
    expect(events).toEqual(['claim', 'pose', 'pose', 'release']);
  });

  it('leaves the camera alone when the route never claimed it', () => {
    const { port, events } = claimed();
    port.restoreOverview();
    expect(events).toEqual([]);
  });

  it('does not reclaim the camera from a stale callback after restoring the overview', () => {
    const { port, events } = claimed();
    port.apply(0.5);
    port.restoreOverview();
    const controller = createRouteController();
    controller.attachCamera(port);
    controller.setProgress(0.7);
    expect(events).toEqual(['claim', 'pose', 'pose', 'release']);
    controller.dispose();
  });
});

/** Injected boundaries that record what happened, in order. */
function setup(mode: RouteMode | null = 'guided', onFault = vi.fn()) {
  const events: string[] = [];
  const applied: number[] = [];
  let locks = 0;
  const camera: RouteCameraPort = {
    apply: (progress) => {
      applied.push(progress);
      events.push(`apply:${progress}`);
    },
  };
  const document: RouteDocumentPort = {
    lock: () => {
      locks += 1;
      events.push('lock');
      let open = true;
      return {
        restore: () => {
          events.push('restore');
          if (open) locks -= 1;
          open = false;
        },
        resume: () => events.push('resume'),
      };
    },
  };
  const controller = createRouteController({ onFault });
  controller.attachCamera(camera);
  controller.attachDocument(document);
  if (mode) controller.setMode(mode);
  events.length = 0;
  applied.length = 0;
  return { controller, controls: controller.controls, camera, document, events, applied, onFault, openLocks: () => locks };
}

const travel = ROUTE_DEFINITION.intervals.find((interval) => interval.kind === 'travel')!;
const midTravel = (travel.start + travel.end) / 2;
const steady = ROUTE_DEFINITION.intervals.find((interval) => interval.kind === 'hold' && interval.stop === 'projects')!;
const midSteady = (steady.start + steady.end) / 2;

describe('route snapshot', () => {
  it('starts inactive at progress 0 on the overview, not held', () => {
    const { controls } = setup(null);
    expect(controls.getSnapshot()).toEqual({ mode: 'inactive', progress: 0, stop: 'overview', isHeld: false });
  });

  it('is frozen and the same object until a value changes', () => {
    const { controller, controls } = setup();
    controller.setProgress(0.5);
    const first = controls.getSnapshot();
    expect(Object.isFrozen(first)).toBe(true);
    controller.setProgress(0.5);
    controller.setMode('guided');
    expect(controls.getSnapshot()).toBe(first);
    controller.setProgress(0.6);
    expect(controls.getSnapshot()).not.toBe(first);
    expect(first.progress).toBe(0.5);
  });

  it('reports the nearest stop', () => {
    const { controller, controls } = setup();
    controller.setProgress(midSteady);
    expect(controls.getSnapshot().stop).toBe('projects');
    controller.setProgress(1);
    expect(controls.getSnapshot().stop).toBe('contact');
  });

  it('clamps progress to 0 to 1 and rejects values that are not finite', () => {
    const { controller, controls } = setup();
    controller.setProgress(7);
    expect(controls.getSnapshot().progress).toBe(1);
    controller.setProgress(-3);
    expect(controls.getSnapshot().progress).toBe(0);
    expect(() => controller.setProgress(Number.NaN)).toThrow(RangeError);
    expect(controls.getSnapshot().progress).toBe(0);
  });

  it('hands the camera the clamped progress when guided', () => {
    const { controller, applied } = setup();
    controller.setProgress(0.3);
    controller.setProgress(2);
    expect(applied).toEqual([0.3, 1]);
  });
});

describe('modes', () => {
  it('ignores progress unless guided, and keeps the last logical point', () => {
    const { controller, controls, applied } = setup();
    controller.setProgress(0.4);
    controller.setMode('reduced-motion');
    controller.setProgress(0.9);
    controller.setMode('inactive');
    controller.setProgress(0.9);
    expect(controls.getSnapshot()).toMatchObject({ mode: 'inactive', progress: 0.4 });
    expect(applied).toEqual([0.4]);
  });

  it('shows the current progress when it becomes guided with a camera', () => {
    const { controller, applied } = setup('reduced-motion');
    controller.setMode('guided');
    expect(applied).toEqual([0]);
  });

  it('shows the current progress when a camera attaches to a guided route', () => {
    const controller = createRouteController();
    controller.setMode('guided');
    const applied: number[] = [];
    controller.attachCamera({ apply: (progress) => applied.push(progress) });
    expect(applied).toEqual([0]);
  });

  it('does not write the scene when reduced motion or inactive', () => {
    const { controller, applied } = setup('reduced-motion');
    controller.setMode('inactive');
    expect(applied).toEqual([]);
  });

  it('goes inactive and reports the fault when the scene write fails', () => {
    const { controller, controls, onFault } = setup();
    const boom = new Error('lost context');
    controller.attachCamera({
      apply: () => {
        throw boom;
      },
    });
    expect(controls.getSnapshot().mode).toBe('inactive');
    expect(onFault).toHaveBeenCalledWith(boom);
  });

  it('stops writing to a camera that has been detached', () => {
    const controller = createRouteController();
    controller.setMode('guided');
    const applied: number[] = [];
    const detach = controller.attachCamera({ apply: (progress) => applied.push(progress) });
    detach();
    detach();
    controller.setProgress(0.5);
    expect(applied).toEqual([0]);
  });
});

describe('subscriptions', () => {
  it('notifies once per change and stops after an idempotent unsubscribe', () => {
    const { controller, controls } = setup();
    const listener = vi.fn();
    const unsubscribe = controls.subscribe(listener);
    controller.setProgress(0.2);
    controller.setProgress(0.2);
    expect(listener).toHaveBeenCalledTimes(1);
    unsubscribe();
    unsubscribe();
    controller.setProgress(0.3);
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('keeps two subscriptions of the same function independent', () => {
    const { controller, controls } = setup();
    const listener = vi.fn();
    const first = controls.subscribe(listener);
    controls.subscribe(listener);
    first();
    first();
    controller.setProgress(0.2);
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('lets a listener unsubscribe itself and still reaches the others', () => {
    const { controller, controls } = setup();
    const later = vi.fn();
    const unsubscribe = controls.subscribe(() => unsubscribe());
    controls.subscribe(later);
    controller.setProgress(0.2);
    expect(later).toHaveBeenCalledTimes(1);
  });

  it('contains a throwing listener and still notifies the rest', () => {
    const { controller, controls, onFault } = setup();
    const boom = new Error('listener');
    const later = vi.fn();
    controls.subscribe(() => {
      throw boom;
    });
    controls.subscribe(later);
    controller.setProgress(0.2);
    expect(later).toHaveBeenCalledTimes(1);
    expect(onFault).toHaveBeenCalledWith(boom);
  });
});

describe('holds', () => {
  it('locks the document on the first hold and publishes isHeld', () => {
    const { controls, events, openLocks } = setup();
    controls.hold();
    expect(events).toEqual(['lock']);
    expect(openLocks()).toBe(1);
    expect(controls.getSnapshot().isHeld).toBe(true);
  });

  it('freezes progress mid-transition and discards attempted advancement', () => {
    const { controller, controls, applied } = setup();
    controller.setProgress(midTravel);
    applied.length = 0;
    const release = controls.hold();
    controller.setProgress(0.9);
    controller.setProgress(0.1);
    expect(controls.getSnapshot().progress).toBe(midTravel);
    expect(applied).toEqual([]);
    release();
    expect(controls.getSnapshot().progress).toBe(midTravel);
    expect(applied).toEqual([midTravel]);
  });

  it('freezes progress during a steady interval and restores that exact point', () => {
    const { controller, controls, applied } = setup();
    controller.setProgress(midSteady);
    applied.length = 0;
    const release = controls.hold();
    controller.setProgress(1);
    release();
    expect(controls.getSnapshot()).toMatchObject({ progress: midSteady, stop: 'projects', isHeld: false });
    expect(applied).toEqual([midSteady]);
  });

  it('resumes ordinary progress after the final release without advancing to the attempted point', () => {
    const { controller, controls } = setup();
    controller.setProgress(0.5);
    const release = controls.hold();
    controller.setProgress(0.95);
    release();
    expect(controls.getSnapshot().progress).toBe(0.5);
    controller.setProgress(0.55);
    expect(controls.getSnapshot().progress).toBe(0.55);
  });

  it('restores the document, then the pose, then resumes scroll updates, in that order', () => {
    const { controller, controls, events } = setup();
    controller.setProgress(0.5);
    events.length = 0;
    const release = controls.hold();
    release();
    expect(events).toEqual(['lock', 'restore', 'apply:0.5', 'resume']);
  });

  it('keeps attempted progress blocked during document restoration', () => {
    const { controller, controls, applied } = setup();
    controller.setProgress(0.5);
    const detach = controller.attachDocument({
      lock: () => ({
        restore: () => controller.setProgress(0.9),
        resume() {},
      }),
    });
    const release = controls.hold();
    applied.length = 0;
    release();
    expect(controls.getSnapshot().progress).toBe(0.5);
    expect(applied).toEqual([0.5]);
    detach();
  });

  it('saves progress and blocks advancement before the document lock is acquired', () => {
    const { controller, controls, applied } = setup();
    controller.setProgress(0.5);
    controller.attachDocument({
      lock: () => {
        controller.setProgress(0.9);
        return { restore() {}, resume() {} };
      },
    });
    applied.length = 0;
    const release = controls.hold();
    expect(controls.getSnapshot()).toMatchObject({ progress: 0.5, isHeld: true });
    release();
    expect(controls.getSnapshot().progress).toBe(0.5);
    expect(applied).toEqual([0.5]);
  });

  it('restores a lock returned after synchronous disposal during acquisition', () => {
    const { controller, controls, applied } = setup();
    const events: string[] = [];
    controller.setProgress(0.5);
    controller.attachDocument({
      lock: () => {
        controller.dispose();
        return { restore: () => events.push('restore'), resume: () => events.push('resume') };
      },
    });
    applied.length = 0;
    const release = controls.hold();
    release();
    expect(controls.getSnapshot()).toMatchObject({ mode: 'inactive', progress: 0.5, isHeld: false });
    expect(events).toEqual(['restore']);
    expect(applied).toEqual([]);
  });

  it('does not resume scroll updates when restoring the saved camera pose fails', () => {
    const { controller, controls, events, onFault } = setup();
    const boom = new Error('camera restore failed');
    let failCameraWrite = false;
    controller.attachCamera({ apply: () => {
      if (failCameraWrite) throw boom;
    } });
    controller.setProgress(0.5);
    const release = controls.hold();
    expect(controls.getSnapshot().isHeld).toBe(true);
    expect(events).toContain('lock');
    failCameraWrite = true;
    release();
    expect(events).toContain('restore');
    expect(controls.getSnapshot()).toMatchObject({ mode: 'inactive', progress: 0.5, isHeld: false });
    expect(events).not.toContain('resume');
    expect(onFault).toHaveBeenCalledWith(boom);
    release();
    controller.setProgress(0.8);
    expect(controls.getSnapshot().progress).toBe(0.5);
  });

  it('does not resume scroll updates when a fault handler disposes during camera restoration', () => {
    const events: string[] = [];
    const boom = new Error('camera restore failed');
    const controller = createRouteController({ onFault: () => controller.dispose() });
    let failCameraWrite = false;
    controller.attachCamera({ apply: () => {
      if (failCameraWrite) throw boom;
    } });
    controller.attachDocument({
      lock: () => {
        events.push('lock');
        return { restore: () => events.push('restore'), resume: () => events.push('resume') };
      },
    });
    controller.setMode('guided');
    controller.setProgress(0.5);
    const release = controller.controls.hold();
    expect(controller.controls.getSnapshot().isHeld).toBe(true);
    expect(events).toContain('lock');
    failCameraWrite = true;
    release();
    expect(events).toContain('restore');
    expect(controller.controls.getSnapshot()).toMatchObject({ mode: 'inactive', isHeld: false });
    expect(events).not.toContain('resume');
    release();
  });

  it('counts nested holds and resumes only on the final release', () => {
    const { controls, events, openLocks } = setup();
    const first = controls.hold();
    const second = controls.hold();
    expect(events.filter((event) => event === 'lock')).toHaveLength(1);
    first();
    expect(controls.getSnapshot().isHeld).toBe(true);
    expect(openLocks()).toBe(1);
    second();
    expect(controls.getSnapshot().isHeld).toBe(false);
    expect(openLocks()).toBe(0);
  });

  it('keeps the first saved point when a nested hold is taken later', () => {
    const { controller, controls, applied } = setup();
    controller.setProgress(0.5);
    const first = controls.hold();
    controller.setProgress(0.7);
    const second = controls.hold();
    first();
    applied.length = 0;
    second();
    expect(applied).toEqual([0.5]);
  });

  it('makes a release idempotent so it cannot drop another holder', () => {
    const { controls } = setup();
    const first = controls.hold();
    controls.hold();
    first();
    first();
    first();
    expect(controls.getSnapshot().isHeld).toBe(true);
  });

  it('can hold again after a full release, saving the new point', () => {
    const { controller, controls, applied } = setup();
    controller.setProgress(0.2);
    controls.hold()();
    controller.setProgress(0.6);
    const release = controls.hold();
    applied.length = 0;
    release();
    expect(applied).toEqual([0.6]);
  });

  it('is a harmless no-op while inactive and never locks', () => {
    const { controls, events } = setup(null);
    const release = controls.hold();
    release();
    release();
    expect(events).toEqual([]);
    expect(controls.getSnapshot().isHeld).toBe(false);
  });

  it('does not let an inactive no-op release end a later real hold', () => {
    const { controller, controls } = setup(null);
    const noop = controls.hold();
    controller.setMode('guided');
    const real = controls.hold();
    noop();
    expect(controls.getSnapshot().isHeld).toBe(true);
    real();
    expect(controls.getSnapshot().isHeld).toBe(false);
  });

  it('holds in reduced motion without a camera journey', () => {
    const { controls, applied, events } = setup('reduced-motion');
    const release = controls.hold();
    expect(events).toEqual(['lock']);
    release();
    expect(applied).toEqual([]);
    expect(events).toEqual(['lock', 'restore', 'resume']);
  });

  it('holds without locking when no document is attached, and releases cleanly', () => {
    const controller = createRouteController();
    controller.setMode('guided');
    const release = controller.controls.hold();
    expect(controller.controls.getSnapshot().isHeld).toBe(true);
    release();
    expect(controller.controls.getSnapshot().isHeld).toBe(false);
  });

  it('goes inactive when locking the document fails, until explicitly reactivated', () => {
    const { controller, controls, onFault, applied } = setup();
    const boom = new Error('no lock');
    let lockAttempts = 0;
    controller.attachDocument({
      lock: () => {
        lockAttempts += 1;
        throw boom;
      },
    });
    const release = controls.hold();
    expect(controls.getSnapshot().isHeld).toBe(false);
    expect(onFault).toHaveBeenCalledWith(boom);
    release();
    controller.setProgress(0.3);
    controls.hold()();
    expect(controls.getSnapshot()).toMatchObject({ mode: 'inactive', progress: 0, isHeld: false });
    expect(applied).toEqual([]);
    expect(lockAttempts).toBe(1);
    controller.setMode('guided');
    controller.setProgress(0.3);
    expect(controls.getSnapshot().progress).toBe(0.3);
  });

  it('goes inactive and skips camera restoration and scroll resume when document restoration throws', () => {
    const { controller, controls, onFault, events, applied } = setup();
    const boom = new Error('restore failed');
    let lockAttempts = 0;
    controller.attachDocument({
      lock: () => {
        lockAttempts += 1;
        return {
          restore: () => { throw boom; },
          resume: () => events.push('resume'),
        };
      },
    });
    controller.setProgress(0.5);
    applied.length = 0;
    events.length = 0;
    const release = controls.hold();
    release();
    const writesAfterFailure = applied.length;
    controller.setProgress(0.8);
    controls.hold()();
    expect(controls.getSnapshot()).toMatchObject({ mode: 'inactive', progress: 0.5, isHeld: false });
    expect(applied).toHaveLength(writesAfterFailure);
    expect(lockAttempts).toBe(1);
    expect(controls.getSnapshot().isHeld).toBe(false);
    expect(onFault).toHaveBeenCalledWith(boom);
    expect(events).not.toContain('resume');
    expect(events).not.toContain('apply:0.5');
  });

  it('invalidates nested releases and publishes inactive when document restoration fails', () => {
    const { controller, controls, onFault, events } = setup();
    const boom = new Error('restore failed');
    controller.attachDocument({
      lock: () => ({ restore: () => { throw boom; }, resume: () => events.push('resume') }),
    });
    const listener = vi.fn();
    controls.subscribe(listener);
    const first = controls.hold();
    const second = controls.hold();
    first();
    second();
    expect(controls.getSnapshot()).toMatchObject({ mode: 'inactive', isHeld: false });
    expect(listener).toHaveBeenCalledTimes(2);
    const notifications = listener.mock.calls.length;
    first();
    second();
    controls.hold()();
    expect(listener).toHaveBeenCalledTimes(notifications);
    expect(events).not.toContain('resume');
    expect(onFault).toHaveBeenCalledWith(boom);
  });

  it('goes inactive when resuming document updates throws', () => {
    const { controller, controls, onFault, events, applied } = setup();
    const boom = new Error('resume failed');
    let lockAttempts = 0;
    controller.attachDocument({
      lock: () => {
        lockAttempts += 1;
        return { restore: () => events.push('restore'), resume: () => { throw boom; } };
      },
    });
    const release = controls.hold();
    expect(controls.getSnapshot().isHeld).toBe(true);
    release();
    const writesAfterFailure = applied.length;
    controller.setProgress(0.8);
    controls.hold()();
    expect(controls.getSnapshot().mode).toBe('inactive');
    expect(applied).toHaveLength(writesAfterFailure);
    expect(lockAttempts).toBe(1);
    expect(onFault).toHaveBeenCalledWith(boom);
  });

  it('restores an active lock when the document port is detached', () => {
    const { controls, controller, openLocks, events } = setup();
    const document: RouteDocumentPort = {
      lock: () => ({ restore: () => events.push('own-restore'), resume: () => events.push('own-resume') }),
    };
    const detach = controller.attachDocument(document);
    controls.hold();
    detach();
    expect(events).toContain('own-restore');
    expect(events).not.toContain('own-resume');
    expect(openLocks()).toBe(0);
  });

  it('goes inactive if detaching the document fails to restore its lock', () => {
    const { controller, controls, onFault, applied } = setup();
    const boom = new Error('detach restore failed');
    const detach = controller.attachDocument({
      lock: () => ({ restore: () => { throw boom; }, resume() {} }),
    });
    const release = controls.hold();
    detach();
    release();
    controller.setProgress(0.7);
    expect(controls.getSnapshot()).toMatchObject({ mode: 'inactive', progress: 0, isHeld: false });
    expect(applied).toEqual([]);
    expect(onFault).toHaveBeenCalledWith(boom);
  });
});

describe('pending mode changes', () => {
  it('keeps the mode while held and applies reduced motion on the final release', () => {
    const { controller, controls, applied } = setup();
    controller.setProgress(0.5);
    applied.length = 0;
    const release = controls.hold();
    controller.setMode('reduced-motion');
    expect(controls.getSnapshot().mode).toBe('guided');
    release();
    expect(controls.getSnapshot()).toMatchObject({ mode: 'reduced-motion', progress: 0.5, isHeld: false });
    expect(applied).toEqual([]);
  });

  it('does not restart guided document travel when reduction arrives during a hold', () => {
    const { controller, controls, events } = setup();
    const release = controls.hold();
    controller.setMode('reduced-motion');
    events.length = 0;
    release();
    expect(events).toEqual(['restore']);
  });

  it('applies the latest pending mode, and drops one that was reverted', () => {
    const { controller, controls, applied } = setup();
    const release = controls.hold();
    controller.setMode('reduced-motion');
    controller.setMode('guided');
    release();
    expect(controls.getSnapshot().mode).toBe('guided');
    expect(applied).toEqual([0]);
  });

  it('publishes one change on the final release', () => {
    const { controller, controls } = setup();
    const release = controls.hold();
    controller.setMode('reduced-motion');
    const listener = vi.fn();
    controls.subscribe(listener);
    release();
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('goes inactive at once while held, releasing the lock and invalidating holds', () => {
    const { controller, controls, events, openLocks } = setup();
    controller.setProgress(0.5);
    const release = controls.hold();
    events.length = 0;
    controller.setMode('inactive');
    expect(controls.getSnapshot()).toEqual({ mode: 'inactive', progress: 0.5, stop: nearestStop(0.5), isHeld: false });
    expect(openLocks()).toBe(0);
    expect(events).toEqual(['restore']);
    release();
    expect(events).toEqual(['restore']);
  });

  it.each(['deactivation', 'disposal'] as const)('blocks cleanup callbacks during %s', (cleanup) => {
    const { controller, controls, applied } = setup();
    controller.setProgress(0.5);
    let nestedRelease: (() => void) | undefined;
    const events: string[] = [];
    controller.attachDocument({
      lock: () => ({
        restore: () => {
          controller.setProgress(0.9);
          nestedRelease = controls.hold();
          events.push(`restore:${controls.getSnapshot().progress}:${controls.getSnapshot().isHeld}`);
        },
        resume() { events.push('resume'); },
      }),
    });
    const release = controls.hold();
    applied.length = 0;
    if (cleanup === 'deactivation') controller.setMode('inactive');
    else controller.dispose();
    nestedRelease?.();
    release();
    expect(controls.getSnapshot()).toMatchObject({ mode: 'inactive', progress: 0.5, isHeld: false });
    expect(events).toEqual(['restore:0.5:true']);
    expect(applied).toEqual([]);
  });

  it('does not let an old release end a hold from a later activation', () => {
    const { controller, controls } = setup();
    const old = controls.hold();
    controller.setMode('inactive');
    controller.setMode('guided');
    const current = controls.hold();
    old();
    expect(controls.getSnapshot().isHeld).toBe(true);
    current();
    expect(controls.getSnapshot().isHeld).toBe(false);
  });
});

describe('disposal', () => {
  it('restores the document without touching the scene and ends every hold', () => {
    const { controller, controls, events, openLocks } = setup();
    controller.setProgress(0.5);
    controls.hold();
    controls.hold();
    events.length = 0;
    controller.dispose();
    expect(events).toEqual(['restore']);
    expect(openLocks()).toBe(0);
    expect(controls.getSnapshot()).toMatchObject({ mode: 'inactive', isHeld: false, progress: 0.5 });
  });

  it('makes outstanding releases harmless', () => {
    const { controller, controls, events } = setup();
    const release = controls.hold();
    controller.dispose();
    events.length = 0;
    release();
    expect(events).toEqual([]);
  });

  it('cannot lock or update the scene afterwards', () => {
    const { controller, controls, events } = setup();
    controller.dispose();
    events.length = 0;
    controller.setMode('guided');
    controller.setProgress(0.5);
    controller.attachCamera({ apply: () => events.push('late-apply') });
    controller.attachDocument({ lock: () => (events.push('late-lock'), { restore() {}, resume() {} }) });
    const release = controls.hold();
    release();
    expect(events).toEqual([]);
    expect(controls.getSnapshot()).toMatchObject({ mode: 'inactive', progress: 0, isHeld: false });
  });

  it('tells subscribers once, then drops them', () => {
    const { controller, controls } = setup();
    const listener = vi.fn();
    controls.subscribe(listener);
    controller.dispose();
    controller.dispose();
    expect(listener).toHaveBeenCalledTimes(1);
    const after = vi.fn();
    const unsubscribe = controls.subscribe(after);
    unsubscribe();
    expect(after).not.toHaveBeenCalled();
  });

  it('still disposes cleanly when restoring the document throws', () => {
    const { controller, controls, onFault } = setup();
    const boom = new Error('restore failed');
    controller.attachDocument({ lock: () => ({ restore: () => { throw boom; }, resume() {} }) });
    controls.hold();
    expect(() => controller.dispose()).not.toThrow();
    expect(onFault).toHaveBeenCalledWith(boom);
    expect(controls.getSnapshot().isHeld).toBe(false);
  });
});

// Separate roots model the DOM/scene renderer boundary; neither may receive host mutation methods.
it('shares stable public controls across DOM and scene providers, with harmless late cleanup', async () => {
  const { createElement } = await import('react');
  const { renderToString } = await import('react-dom/server');
  const { RouteProvider, useRouteControls } = await import('./RouteContext');
  const controller = createRouteController();
  const seen: import('./contracts').RouteControls[] = [];
  function Consumer() {
    seen.push(useRouteControls());
    return null;
  }
  const render = () => renderToString(createElement(RouteProvider, { controls: controller.controls }, createElement(Consumer)));
  render();
  render();
  expect(seen).toEqual([controller.controls, controller.controls]);
  expect(seen[0]).toBe(seen[1]);
  expect(Object.keys(seen[0]).sort()).toEqual(['getSnapshot', 'hold', 'subscribe']);
  const dom = seen[0];
  const scene = seen[1];
  const changed = vi.fn();
  const unsubscribe = dom.subscribe(changed);
  const inactiveRelease = scene.hold();
  inactiveRelease();
  inactiveRelease();
  expect(changed).not.toHaveBeenCalled();
  controller.setMode('guided');
  controller.setProgress(0.173);
  const saved = dom.getSnapshot();
  const releaseDOM = dom.hold();
  const releaseScene = scene.hold();
  controller.setProgress(0.9);
  releaseDOM();
  releaseDOM();
  expect(scene.getSnapshot().isHeld).toBe(true);
  releaseScene();
  expect(dom.getSnapshot().isHeld).toBe(false);
  expect(Math.abs(dom.getSnapshot().progress - saved.progress)).toBeLessThanOrEqual(0.0001);
  const lateRelease = scene.hold();
  controller.dispose();
  const calls = changed.mock.calls.length;
  lateRelease();
  lateRelease();
  unsubscribe();
  unsubscribe();
  dom.hold()();
  dom.subscribe(changed)();
  expect(changed).toHaveBeenCalledTimes(calls);
  expect(dom.getSnapshot().mode).toBe('inactive');
});

it('requires an explicit route provider for a consumer', async () => {
  const { createElement } = await import('react');
  const { renderToString } = await import('react-dom/server');
  const { useRouteControls } = await import('./RouteContext');
  function Consumer() { useRouteControls(); return null; }
  expect(() => renderToString(createElement(Consumer))).toThrow('Habitat Stage');
});
