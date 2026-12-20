import type { PropState } from './contracts';

/**
 * Advances normalized progress in seconds (0.6 up, 0.4 down).
 * The caller selects popping/sinking on visibility changes, retaining progress
 * to reverse continuously. Reduced motion settles immediately in that direction.
 */
export function popStep(
  state: PropState,
  progress: number,
  dt: number,
  motion: boolean,
): { state: PropState; progress: number } {
  if (!motion || state === 'shown' || state === 'hidden') {
    const shown = state === 'shown' || state === 'popping';
    return { state: shown ? 'shown' : 'hidden', progress: shown ? 1 : 0 };
  }
  const direction = state === 'popping' ? 1 / 0.6 : -1 / 0.4;
  const next = Math.max(0, Math.min(1, progress + Math.max(0, dt) * direction));
  return {
    state: state === 'popping' && next === 1 ? 'shown'
      : state === 'sinking' && next === 0 ? 'hidden' : state,
    progress: next,
  };
}

/** Maps progress to scale and vertical lift in Cage Prop units, with under 8% overshoot. */
export function popTransform(progress: number): { scale: number; lift: number } {
  const t = Math.max(0, Math.min(1, progress)) - 1;
  // A gentle back-out curve: its maximum is 1 + 1/27, below the 1.08 limit.
  const scale = 1 + 2 * t ** 3 + t ** 2;
  return { scale, lift: scale - 1 };
}
