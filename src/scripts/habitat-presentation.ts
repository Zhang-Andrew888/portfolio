import { MOOD_STORAGE_KEY } from '../data/site';
import { REDUCED_MOTION_QUERY } from './motion';

export type Mood = 'day' | 'night';

/** What the page and the scene present: one effective mood and the live reduced-motion setting. */
export interface PresentationState {
  readonly mood: Mood;
  readonly reducedMotion: boolean;
}

export interface MediaQueryListLike {
  matches: boolean;
  addEventListener(type: 'change', listener: (event: { matches: boolean }) => void): void;
  removeEventListener(type: 'change', listener: (event: { matches: boolean }) => void): void;
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

/** The browser pieces the controller touches, injectable for tests. */
export interface PresentationEnvironment {
  root: { dataset: DOMStringMap };
  matchMedia(query: string): MediaQueryListLike;
  /** The Visitor's saved-preference storage. May throw or return null when storage is blocked. */
  storage(): StorageLike | null;
}

export interface PresentationController {
  /** The current state. The same object is returned until something changes. */
  getState(): PresentationState;
  /** Calls `listener` with the new state after each change. Returns the function that stops it. */
  subscribe(listener: (state: PresentationState) => void): () => void;
  /** The Visitor's choice. It wins over the saved value and the system setting for the rest of the visit. */
  setMood(mood: Mood): void;
  toggleMood(): void;
  /** Stops listening to the system and drops every subscriber. */
  destroy(): void;
}

const DARK_QUERY = '(prefers-color-scheme: dark)';

export function browserEnvironment(): PresentationEnvironment {
  return {
    root: document.documentElement,
    matchMedia: (query) => window.matchMedia(query),
    storage: () => window.localStorage,
  };
}

function isMood(value: unknown): value is Mood {
  return value === 'day' || value === 'night';
}

/**
 * Manages the effective mood: the Visitor's choice this visit, else a valid saved choice, else the system
 * setting. Storage failures never break it. Initial mood comes from the first-paint script's result when valid.
 */
export function createPresentationController(
  env: PresentationEnvironment = browserEnvironment(),
): PresentationController {
  const dark = env.matchMedia(DARK_QUERY);
  const reduced = env.matchMedia(REDUCED_MOTION_QUERY);
  const listeners = new Set<(state: PresentationState) => void>();
  let manual: Mood | null = null;
  let destroyed = false;

  const readSaved = (): Mood | null => {
    try {
      const saved = env.storage()?.getItem(MOOD_STORAGE_KEY);
      return isMood(saved) ? saved : null;
    } catch {
      return null;
    }
  };
  const resolveMood = (): Mood => manual ?? readSaved() ?? (dark.matches ? 'night' : 'day');

  const firstPaint = env.root.dataset.mood;
  let state: PresentationState = {
    mood: isMood(firstPaint) ? firstPaint : resolveMood(),
    reducedMotion: reduced.matches,
  };
  env.root.dataset.mood = state.mood;

  const update = (next: Partial<PresentationState>) => {
    if (destroyed) return;
    const merged = { ...state, ...next };
    if (merged.mood === state.mood && merged.reducedMotion === state.reducedMotion) return;
    state = merged;
    env.root.dataset.mood = state.mood;
    listeners.forEach((listener) => listener(state));
  };

  const onDarkChange = () => update({ mood: resolveMood() });
  const onReducedChange = (event: { matches: boolean }) => update({ reducedMotion: event.matches });
  dark.addEventListener('change', onDarkChange);
  reduced.addEventListener('change', onReducedChange);

  const setMood = (mood: Mood) => {
    if (destroyed || !isMood(mood)) return;
    manual = mood;
    try {
      env.storage()?.setItem(MOOD_STORAGE_KEY, mood);
    } catch {
      /* storage unavailable: the choice lasts for this visit only */
    }
    update({ mood });
  };

  return {
    getState: () => state,
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    setMood,
    toggleMood: () => setMood(state.mood === 'night' ? 'day' : 'night'),
    destroy() {
      destroyed = true;
      dark.removeEventListener('change', onDarkChange);
      reduced.removeEventListener('change', onReducedChange);
      listeners.clear();
    },
  };
}
