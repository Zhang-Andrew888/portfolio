import { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { shouldRunMotion } from '../../../scripts/motion';

const HASH = '#library';

/**
 * Going into the library and out again. The address bar holds the request, so Back leaves.
 * `door` runs from 0 (on the route) to 1 (at the doorway) for the town camera to follow.
 */
export function useVisit() {
  const [requested, setRequested] = useState(false);
  const [inside, setInside] = useState(false);
  // True from the first step in until the town is back and can be used again.
  const [away, setAway] = useState(false);
  const door = useRef({ value: 0 });
  const veil = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // A reload starts outside, where leaving has somewhere to return to.
    if (location.hash === HASH) history.replaceState(null, '', location.pathname + location.search);
    const sync = () => setRequested(location.hash === HASH);
    window.addEventListener('popstate', sync);
    return () => window.removeEventListener('popstate', sync);
  }, []);

  useEffect(() => {
    if (requested) {
      document.documentElement.dataset.room = '';
      setAway(true);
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
        .call(() => setInside(true))
        .to(veil.current, { opacity: 0, duration: 0.5 }, '+=0.3');
    } else if (door.current.value > 0) {
      timeline
        .to(veil.current, { opacity: 1, duration: 0.3 })
        .call(() => setInside(false))
        .to(veil.current, { opacity: 0, duration: 0.4 })
        .to(door.current, { value: 0, duration: 0.9, ease: 'power2.out' }, '<');
    }
    return () => {
      timeline.kill();
    };
  }, [requested]);

  const enter = useCallback(() => {
    if (location.hash === HASH) return;
    history.pushState(null, '', HASH);
    setRequested(true);
  }, []);
  const leave = useCallback(() => history.back(), []);

  return { requested, inside, away, door, veil, enter, leave };
}
