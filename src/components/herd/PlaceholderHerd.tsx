import { useEffect, useRef } from 'react';
import type { ComponentType } from 'react';
import type { HerdProps, HerdState } from '../stage/contracts';

/** The state the placeholder reports: `arrived` is true once the Herd has been in view. */
export function placeholderState(motion: boolean, inView: boolean, arrived: boolean): HerdState {
  if (!motion) return 'still';
  return inView || arrived ? 'lingering' : 'away';
}

const PlaceholderHerd: ComponentType<HerdProps> = ({ motion, inView, onStateChange }) => {
  const arrived = useRef(false);

  useEffect(() => {
    onStateChange(placeholderState(motion, inView, arrived.current));
    if (inView) arrived.current = true;
  }, [motion, inView, onStateChange]);

  return null;
};

export default PlaceholderHerd;
