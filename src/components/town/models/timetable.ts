import { LOTS, RAILWAY } from './town-plan';

/** Seconds the train waits at the station, takes to or from a tunnel, and is out of sight. */
const WAIT = 14;
const RIDE = 10;
const AWAY = 4;

/** The middle of the train while it waits, with all of it inside the station. */
export const STOP = LOTS.trainStation.at[0];
/** Far enough into a tunnel to hide the whole train. */
const HIDDEN = RAILWAY.end + 4;

/** Where the middle of the train is along the track. It comes from the right, waits, and leaves to the left. */
export function trainAt(time: number): number {
  const t = time % (WAIT + RIDE + AWAY + RIDE);
  if (t < WAIT) return STOP;
  // Speeds up out of the station, and slows down into it.
  if (t < WAIT + RIDE) return STOP + (-HIDDEN - STOP) * ((t - WAIT) / RIDE) ** 2;
  if (t < WAIT + RIDE + AWAY) return HIDDEN;
  return STOP + (HIDDEN - STOP) * (1 - (t - WAIT - RIDE - AWAY) / RIDE) ** 2;
}
