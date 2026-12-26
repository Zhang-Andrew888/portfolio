import type { HerdState } from '../stage/contracts';
import { ARRIVAL_SECONDS } from './behavior';

export interface HerdVisit {
  motion: boolean;
  inView: boolean;
  /** Visible Herd-clock time when this visit first came into view, or null before that. */
  arrivedAt: number | null;
  /** Visible Herd-clock time in seconds. */
  now: number;
  /** True after Wheek at Me has left view once in this visit, including during arrival. */
  hasPaused: boolean;
}

/**
 * Reports the `HerdState` for the current visit.
 * Arrival happens only once: after a pause, returning is `lingering` even if the first arrival was interrupted.
 */
export function herdState({ motion, inView, arrivedAt, now, hasPaused }: HerdVisit): HerdState {
  if (!motion) return 'still';
  if (!inView) return arrivedAt !== null || hasPaused ? 'paused' : 'away';
  if (hasPaused) return 'lingering';
  if (arrivedAt === null || now - arrivedAt < ARRIVAL_SECONDS) return 'arriving';
  return 'lingering';
}
