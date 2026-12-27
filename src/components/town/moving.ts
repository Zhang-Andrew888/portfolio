import { createContext, useContext, useEffect, useState } from 'react';
import { REDUCED_MOTION_QUERY, shouldRunMotion } from '../../scripts/motion';

/** False when the Visitor asked for less motion. */
export const Moving = createContext(true);
export const useMoving = () => useContext(Moving);

export function useMotionSetting(): boolean {
  const [moving, setMoving] = useState(() => shouldRunMotion());
  useEffect(() => {
    const query = window.matchMedia(REDUCED_MOTION_QUERY);
    const sync = () => setMoving(shouldRunMotion());
    query.addEventListener('change', sync);
    return () => query.removeEventListener('change', sync);
  }, []);
  return moving;
}
