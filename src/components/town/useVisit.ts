import { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { shouldRunMotion } from '../../scripts/motion';
import { PLACE_IDS, type PlaceId } from './buildings';

const requestedPlace = () => PLACE_IDS.find((id) => location.hash === `#${id}`) ?? null;

/** How far the town camera has gone from the route (0) to a place's doorway (1). */
export interface Approach {
  place: PlaceId;
  value: number;
}

/**
 * Going into a building and out again. The address bar holds the request, so Back leaves.
 */
export function useVisit() {
  const [requested, setRequested] = useState<PlaceId | null>(null);
  const [inside, setInside] = useState<PlaceId | null>(null);
  // True from the first step in until the town is back and can be used again.
  const [away, setAway] = useState(false);
  const door = useRef<Approach>({ place: 'library', value: 0 });
  const veil = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // A reload starts outside, where leaving has somewhere to return to.
    if (requestedPlace()) history.replaceState(null, '', location.pathname + location.search);
    const sync = () => setRequested(requestedPlace());
    window.addEventListener('popstate', sync);
    return () => window.removeEventListener('popstate', sync);
  }, []);

  useEffect(() => {
    if (requested) {
      document.documentElement.dataset.room = '';
      setAway(true);
      door.current.place = requested;
    }
    const settle = () => {
      if (requested) return;
      delete document.documentElement.dataset.room;
      setAway(false);
    };
    if (!veil.current) return settle();
    if (!shouldRunMotion()) {
      // A cut: no frames to wait for.
      door.current.value = requested ? 1 : 0;
      gsap.set(veil.current, { opacity: 0 });
      setInside(requested);
      return settle();
    }
    const timeline = gsap.timeline({ onComplete: settle });
    if (requested) {
      timeline
        .to(door.current, { value: 1, duration: 0.9, ease: 'power2.in' })
        .to(veil.current, { opacity: 1, duration: 0.3 }, '-=0.3')
        .call(() => setInside(requested))
        .to(veil.current, { opacity: 0, duration: 0.5 }, '+=0.3');
    } else if (door.current.value > 0) {
      timeline
        .to(veil.current, { opacity: 1, duration: 0.3 })
        .call(() => setInside(null))
        .to(veil.current, { opacity: 0, duration: 0.4 })
        .to(door.current, { value: 0, duration: 0.9, ease: 'power2.out' }, '<');
    }
    return () => {
      timeline.kill();
    };
  }, [requested]);

  const enter = useCallback((place: PlaceId) => {
    if (requestedPlace()) return;
    history.pushState(null, '', `#${place}`);
    setRequested(place);
  }, []);
  const leave = useCallback(() => history.back(), []);

  return { requested, inside, away, door, veil, enter, leave };
}
