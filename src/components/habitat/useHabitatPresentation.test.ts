import { describe, it, expect } from 'vitest';
import { createPresentationStore, type PresentationSource } from './useHabitatPresentation';

function fakeSource(initial: { mood?: string; reducedMotion?: boolean } = {}) {
  const root = { dataset: { mood: initial.mood } as DOMStringMap };
  const reduced = { matches: initial.reducedMotion ?? false, listeners: new Set<(e: { matches: boolean }) => void>() };
  const moodListeners = new Set<() => void>();
  const source: PresentationSource = {
    root,
    reducedMotion: {
      get matches() {
        return reduced.matches;
      },
      addEventListener: (_type, listener) => reduced.listeners.add(listener),
      removeEventListener: (_type, listener) => reduced.listeners.delete(listener),
    },
    observeMood(onChange) {
      moodListeners.add(onChange);
      return () => moodListeners.delete(onChange);
    },
  };
  return {
    source,
    setMood(mood: string) {
      root.dataset.mood = mood;
      moodListeners.forEach((listener) => listener());
    },
    setReducedMotion(matches: boolean) {
      reduced.matches = matches;
      reduced.listeners.forEach((listener) => listener({ matches }));
    },
    listenerCount: () => moodListeners.size + reduced.listeners.size,
  };
}

describe('the presentation store', () => {
  it('starts from the mood the page already shows and the live reduced-motion setting', () => {
    const { source } = fakeSource({ mood: 'night', reducedMotion: true });
    expect(createPresentationStore(source).getSnapshot()).toEqual({ mood: 'night', reducedMotion: true });
  });

  it('falls back to Day when the page has no valid mood', () => {
    expect(createPresentationStore(fakeSource({ mood: 'dusk' }).source).getSnapshot().mood).toBe('day');
    expect(createPresentationStore(fakeSource().source).getSnapshot().mood).toBe('day');
  });

  it('follows the page mood as the controller changes it, and tells subscribers once per change', () => {
    const fake = fakeSource({ mood: 'day' });
    const store = createPresentationStore(fake.source);
    let calls = 0;
    store.subscribe(() => calls++);
    fake.setMood('night');
    expect(store.getSnapshot().mood).toBe('night');
    expect(calls).toBe(1);
  });

  it('publishes a live reduced-motion change without touching the mood', () => {
    const fake = fakeSource({ mood: 'night' });
    const store = createPresentationStore(fake.source);
    store.subscribe(() => {});
    fake.setReducedMotion(true);
    expect(store.getSnapshot()).toEqual({ mood: 'night', reducedMotion: true });
  });

  it('keeps the same snapshot object until something changes', () => {
    const fake = fakeSource({ mood: 'day' });
    const store = createPresentationStore(fake.source);
    const unsubscribe = store.subscribe(() => {});
    const first = store.getSnapshot();
    fake.setMood('day');
    expect(store.getSnapshot()).toBe(first);
    fake.setMood('night');
    expect(store.getSnapshot()).not.toBe(first);
    unsubscribe();
  });

  it('stops listening to the page when the last subscriber leaves', () => {
    const fake = fakeSource({ mood: 'day' });
    const store = createPresentationStore(fake.source);
    const stopA = store.subscribe(() => {});
    const stopB = store.subscribe(() => {});
    expect(fake.listenerCount()).toBeGreaterThan(0);
    stopA();
    expect(fake.listenerCount()).toBeGreaterThan(0);
    stopB();
    expect(fake.listenerCount()).toBe(0);
  });
});
