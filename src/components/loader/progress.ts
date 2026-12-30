/** How far the town has got, in order. `off` means there is no 3D, so the page is read as plain HTML. */
export type Milestone = 'page' | 'code' | 'drawn' | 'off';

/** Tells the loading screen how far the town has got. */
export function report(milestone: Milestone): void {
  document.documentElement.dataset.progress = milestone;
}

/** The shortest time from 0 to 100%, so the walk is always long enough to enjoy. */
export const WALK_MS = 2000;

/** The furthest the count may creep before the next milestone is reached. */
const CEILING = { start: 30, page: 75, code: 95, drawn: 100 } as const;

/** One stretch of the walk: where it ends, how long it takes and how it is eased. */
export interface Leg {
  to: number;
  duration: number;
  easing: string;
}

/** The next stretch, from `current` percent, `elapsed` milliseconds after setting off. */
export function nextLeg(milestone: keyof typeof CEILING, current: number, elapsed: number): Leg {
  const to = CEILING[milestone];
  const left = Math.max(0, to - current);
  if (milestone === 'drawn') {
    // Catch up at a brisk trot when the town took longer than the walk.
    return { to, duration: Math.max(WALK_MS - elapsed, left * 12), easing: 'linear' };
  }
  // Sets off at walking pace, then slows down for as long as the town keeps it waiting.
  return { to, duration: (left / 100) * WALK_MS * 3, easing: 'cubic-bezier(0.2, 0.6, 0.4, 1)' };
}
