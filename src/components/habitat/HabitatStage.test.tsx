import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { RouteController } from './route/contracts';

const visit = vi.hoisted(() => ({
  effects: [] as Array<() => void | (() => void)>,
  status: 'loading' as 'loading' | 'fallback',
  controller: null as RouteController | null,
}));

// Exercise the host's effects before a scene can attach, without requiring WebGL.
vi.mock('react', async (original) => ({
  ...await original<typeof import('react')>(),
  useEffect: (effect: () => void | (() => void)) => { visit.effects.push(effect); },
  useCallback: (callback: unknown) => callback,
  useRef: (current: unknown) => ({ current }),
  useState: (initial: unknown) => {
    const value = typeof initial === 'function' ? initial() : initial;
    if (value && typeof value === 'object' && 'controls' in value) visit.controller = value as RouteController;
    const state = value && typeof value === 'object' && 'kind' in value
      ? { kind: visit.status, reason: 'unsupported' }
      : value;
    return [state, () => {}];
  },
}));
vi.mock('./useHabitatPresentation', () => ({
  useHabitatPresentation: () => ({ mood: 'day', reducedMotion: true }),
}));

import HabitatStage from './HabitatStage';

beforeEach(() => {
  visit.effects = [];
  visit.controller = null;
  vi.stubGlobal('window', { dispatchEvent: vi.fn() });
});
afterEach(() => { vi.unstubAllGlobals(); });

it.each(['loading', 'fallback'] as const)('keeps holds harmless while the Habitat is %s with reduced motion', (status) => {
  visit.status = status;
  HabitatStage();
  // The lifecycle effect needs a mounted scene; run only presentation and route effects.
  visit.effects[1]();
  visit.effects[2]();
  const controls = visit.controller!.controls;
  expect(controls.getSnapshot()).toMatchObject({ mode: 'inactive', isHeld: false });
  const release = controls.hold();
  expect(controls.getSnapshot()).toMatchObject({ mode: 'inactive', isHeld: false });
  release();
  expect(controls.getSnapshot()).toMatchObject({ mode: 'inactive', isHeld: false });
});
