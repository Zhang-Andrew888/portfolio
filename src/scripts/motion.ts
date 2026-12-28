export const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

/** False when the visitor asked for less motion. */
export function shouldRunMotion(): boolean {
  return !window.matchMedia(REDUCED_MOTION_QUERY).matches;
}
