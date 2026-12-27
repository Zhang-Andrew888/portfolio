import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

/** The page's scroll position from 0 to 1, eased by GSAP. Read `.current` every frame. */
export function useScrollProgress(ease: boolean) {
  const progress = useRef(0);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    // Ease by the clock, so a slow machine still arrives in under a second of scrubbing.
    gsap.ticker.lagSmoothing(0);
    const state = { value: 0 };
    const tween = gsap.to(state, {
      value: 1,
      ease: 'none',
      scrollTrigger: { start: 0, end: 'max', scrub: ease ? 0.8 : true },
      onUpdate: () => {
        progress.current = state.value;
      },
    });
    return () => {
      tween.scrollTrigger?.kill();
      tween.kill();
    };
  }, [ease]);

  return progress;
}
