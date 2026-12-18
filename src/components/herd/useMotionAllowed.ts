import { useEffect, useState } from 'react';
import { REDUCED_MOTION_QUERY, shouldRunMotion } from '../../scripts/motion';

/** Whether motion may run right now; follows Plain Mode and the Visitor's reduced-motion setting. */
export function useMotionAllowed(): boolean {
  const [allowed, setAllowed] = useState(() => shouldRunMotion());

  useEffect(() => {
    const update = () => setAllowed(shouldRunMotion());
    update();
    const plainObserver = new MutationObserver(update);
    plainObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-plain'],
    });
    const motion = window.matchMedia(REDUCED_MOTION_QUERY);
    motion.addEventListener('change', update);
    return () => {
      plainObserver.disconnect();
      motion.removeEventListener('change', update);
    };
  }, []);

  return allowed;
}
