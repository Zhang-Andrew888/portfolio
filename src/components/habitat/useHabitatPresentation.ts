import { useSyncExternalStore } from 'react';
import { REDUCED_MOTION_QUERY } from '../../scripts/motion';
import type { MediaQueryListLike, PresentationState } from '../../scripts/habitat-presentation';

/** What the store reads from the page, injectable for tests. */
export interface PresentationSource {
  root: { dataset: DOMStringMap };
  reducedMotion: MediaQueryListLike;
  /** Calls `onChange` after the page's `data-mood` changes. Returns the function that stops it. */
  observeMood(onChange: () => void): () => void;
}

export interface PresentationStore {
  /** The same object until the mood or reduced-motion setting changes. */
  getSnapshot(): PresentationState;
  subscribe(listener: () => void): () => void;
}

function pageSource(): PresentationSource {
  return {
    root: document.documentElement,
    reducedMotion: window.matchMedia(REDUCED_MOTION_QUERY),
    observeMood(onChange) {
      const observer = new MutationObserver(onChange);
      observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-mood'] });
      return () => observer.disconnect();
    },
  };
}

/**
 * A read-only view of the effective mood and reduced-motion setting. The presentation controller owns
 * both (it writes the root's `data-mood`), so the scene follows the page and keeps no preference of its own.
 */
export function createPresentationStore(source: PresentationSource): PresentationStore {
  let snapshot: PresentationState = { mood: 'day', reducedMotion: false };

  const getSnapshot = () => {
    const mood = source.root.dataset.mood === 'night' ? 'night' : 'day';
    const reducedMotion = source.reducedMotion.matches;
    if (mood !== snapshot.mood || reducedMotion !== snapshot.reducedMotion) snapshot = { mood, reducedMotion };
    return snapshot;
  };
  getSnapshot();

  return {
    getSnapshot,
    subscribe(listener) {
      let last = getSnapshot();
      const onChange = () => {
        const next = getSnapshot();
        if (next === last) return;
        last = next;
        listener();
      };
      const stopMood = source.observeMood(onChange);
      source.reducedMotion.addEventListener('change', onChange);
      return () => {
        stopMood();
        source.reducedMotion.removeEventListener('change', onChange);
      };
    },
  };
}

const SERVER_SNAPSHOT: PresentationState = { mood: 'day', reducedMotion: false };

let pageStore: PresentationStore | null = null;
// Created on first use in the browser, so rendering on the server never touches the page.
const clientStore = () => (pageStore ??= createPresentationStore(pageSource()));
const subscribe = (listener: () => void) => clientStore().subscribe(listener);
const getSnapshot = () => clientStore().getSnapshot();

/** The effective mood and live reduced-motion setting. Day with motion allowed on the server. */
export function useHabitatPresentation(): PresentationState {
  return useSyncExternalStore(subscribe, getSnapshot, () => SERVER_SNAPSHOT);
}
