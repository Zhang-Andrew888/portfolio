import { describe, it, expect, vi } from 'vitest';
import {
  createPresentationController,
  type MediaQueryListLike,
  type PresentationEnvironment,
  type StorageLike,
} from './habitat-presentation';
import { MOOD_STORAGE_KEY } from '../data/site';

class FakeMedia implements MediaQueryListLike {
  listeners = new Set<(event: { matches: boolean }) => void>();
  constructor(public matches: boolean) {}
  addEventListener(_type: 'change', listener: (event: { matches: boolean }) => void) {
    this.listeners.add(listener);
  }
  removeEventListener(_type: 'change', listener: (event: { matches: boolean }) => void) {
    this.listeners.delete(listener);
  }
  set(matches: boolean) {
    this.matches = matches;
    this.listeners.forEach((listener) => listener({ matches }));
  }
}

function memoryStorage(initial: Record<string, string> = {}): StorageLike & { data: Record<string, string> } {
  const data = { ...initial };
  return {
    data,
    getItem: (key) => data[key] ?? null,
    setItem: (key, value) => {
      data[key] = value;
    },
  };
}

function setup(options: {
  stored?: string;
  firstPaint?: string;
  dark?: boolean;
  reduced?: boolean;
  storage?: () => StorageLike | null;
}) {
  const dark = new FakeMedia(options.dark ?? false);
  const reduced = new FakeMedia(options.reduced ?? false);
  const storage = memoryStorage(options.stored === undefined ? {} : { [MOOD_STORAGE_KEY]: options.stored });
  const dataset: DOMStringMap = options.firstPaint ? { mood: options.firstPaint } : {};
  const env: PresentationEnvironment = {
    root: { dataset },
    matchMedia: (query) => (query.includes('prefers-reduced-motion') ? reduced : dark),
    storage: options.storage ?? (() => storage),
  };
  return { env, dark, reduced, storage, dataset };
}

const blockedStorage = () => {
  throw new DOMException('blocked', 'SecurityError');
};

describe('initial mood', () => {
  it('uses a saved choice over the system setting', () => {
    const { env, dataset } = setup({ stored: 'day', dark: true });
    const controller = createPresentationController(env);
    expect(controller.getState().mood).toBe('day');
    expect(dataset.mood).toBe('day');
  });

  it('follows the system setting when nothing is saved', () => {
    expect(createPresentationController(setup({ dark: true }).env).getState().mood).toBe('night');
    expect(createPresentationController(setup({ dark: false }).env).getState().mood).toBe('day');
  });

  it('falls back to the system setting when the saved value is invalid', () => {
    const { env } = setup({ stored: 'twilight', dark: true });
    expect(createPresentationController(env).getState().mood).toBe('night');
  });

  it('keeps the mood the first-paint script already put on the page', () => {
    const { env, dataset } = setup({ firstPaint: 'night', dark: false });
    expect(createPresentationController(env).getState().mood).toBe('night');
    expect(dataset.mood).toBe('night');
  });

  it('ignores an invalid first-paint value', () => {
    const { env, dataset } = setup({ firstPaint: 'dusk', stored: 'night' });
    expect(createPresentationController(env).getState().mood).toBe('night');
    expect(dataset.mood).toBe('night');
  });

  it('uses the system setting when storage is blocked', () => {
    const { env } = setup({ dark: true, storage: blockedStorage });
    expect(createPresentationController(env).getState().mood).toBe('night');
  });
});

describe('manual choice', () => {
  it('applies to the page, is saved, and is published', () => {
    const { env, storage, dataset } = setup({ dark: false });
    const controller = createPresentationController(env);
    const listener = vi.fn();
    controller.subscribe(listener);
    controller.setMood('night');
    expect(controller.getState().mood).toBe('night');
    expect(dataset.mood).toBe('night');
    expect(storage.data[MOOD_STORAGE_KEY]).toBe('night');
    expect(listener).toHaveBeenCalledTimes(1);
    expect(listener).toHaveBeenCalledWith({ mood: 'night', reducedMotion: false });
  });

  it('toggles between Day and Night', () => {
    const controller = createPresentationController(setup({ dark: false }).env);
    controller.toggleMood();
    expect(controller.getState().mood).toBe('night');
    controller.toggleMood();
    expect(controller.getState().mood).toBe('day');
  });

  it('is kept for the visit when storage is blocked', () => {
    const { env, dark } = setup({ dark: false, storage: blockedStorage });
    const controller = createPresentationController(env);
    controller.setMood('night');
    expect(controller.getState().mood).toBe('night');
    dark.set(false);
    dark.set(true);
    dark.set(false);
    expect(controller.getState().mood).toBe('night');
  });

  it('is kept for the visit when saving fails', () => {
    const storage: StorageLike = {
      getItem: () => null,
      setItem: () => {
        throw new DOMException('full', 'QuotaExceededError');
      },
    };
    const controller = createPresentationController(setup({ storage: () => storage }).env);
    expect(() => controller.setMood('night')).not.toThrow();
    expect(controller.getState().mood).toBe('night');
  });

  it('ignores a value that is not a mood', () => {
    const controller = createPresentationController(setup({}).env);
    controller.setMood('dusk' as never);
    expect(controller.getState().mood).toBe('day');
  });

  it('does not notify when the mood is unchanged', () => {
    const controller = createPresentationController(setup({}).env);
    const listener = vi.fn();
    controller.subscribe(listener);
    controller.setMood('day');
    expect(listener).not.toHaveBeenCalled();
  });
});

describe('live system changes', () => {
  it('are followed while there is no saved or manual choice', () => {
    const { env, dark, dataset } = setup({ dark: false });
    const controller = createPresentationController(env);
    const listener = vi.fn();
    controller.subscribe(listener);
    dark.set(true);
    expect(controller.getState().mood).toBe('night');
    expect(dataset.mood).toBe('night');
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('are ignored when a valid choice is saved', () => {
    const { env, dark } = setup({ stored: 'day', dark: false });
    const controller = createPresentationController(env);
    dark.set(true);
    expect(controller.getState().mood).toBe('day');
  });

  it('are followed when the saved value is invalid', () => {
    const { env, dark } = setup({ stored: 'twilight', dark: false });
    const controller = createPresentationController(env);
    dark.set(true);
    expect(controller.getState().mood).toBe('night');
  });

  it('are ignored after a manual choice', () => {
    const { env, dark } = setup({ dark: false });
    const controller = createPresentationController(env);
    controller.setMood('day');
    dark.set(true);
    expect(controller.getState().mood).toBe('day');
  });
});

describe('reduced motion', () => {
  it('starts from the system setting', () => {
    expect(createPresentationController(setup({ reduced: true }).env).getState().reducedMotion).toBe(true);
    expect(createPresentationController(setup({ reduced: false }).env).getState().reducedMotion).toBe(false);
  });

  it('publishes live changes without touching the mood', () => {
    const { env, reduced, dataset } = setup({ stored: 'night' });
    const controller = createPresentationController(env);
    const listener = vi.fn();
    controller.subscribe(listener);
    reduced.set(true);
    expect(controller.getState()).toEqual({ mood: 'night', reducedMotion: true });
    expect(listener).toHaveBeenCalledWith({ mood: 'night', reducedMotion: true });
    expect(dataset.mood).toBe('night');
  });
});

describe('snapshots and cleanup', () => {
  it('returns the same snapshot until something changes', () => {
    const controller = createPresentationController(setup({}).env);
    expect(controller.getState()).toBe(controller.getState());
    const before = controller.getState();
    controller.setMood('night');
    expect(controller.getState()).not.toBe(before);
  });

  it('stops notifying a subscriber that unsubscribed', () => {
    const controller = createPresentationController(setup({}).env);
    const kept = vi.fn();
    const dropped = vi.fn();
    controller.subscribe(kept);
    const unsubscribe = controller.subscribe(dropped);
    unsubscribe();
    controller.setMood('night');
    expect(kept).toHaveBeenCalledTimes(1);
    expect(dropped).not.toHaveBeenCalled();
  });

  it('removes its system listeners and goes quiet on destroy', () => {
    const { env, dark, reduced, dataset } = setup({ dark: false });
    const controller = createPresentationController(env);
    const listener = vi.fn();
    controller.subscribe(listener);
    expect(dark.listeners.size).toBe(1);
    expect(reduced.listeners.size).toBe(1);
    controller.destroy();
    expect(dark.listeners.size).toBe(0);
    expect(reduced.listeners.size).toBe(0);
    dark.set(true);
    reduced.set(true);
    controller.setMood('night');
    expect(listener).not.toHaveBeenCalled();
    expect(dataset.mood).toBe('day');
  });
});
