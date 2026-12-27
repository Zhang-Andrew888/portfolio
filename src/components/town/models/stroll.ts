import type { MochiActivity } from '../../mochi/rig';
import type { Vec3 } from './kit';

export interface Route {
  from: Vec3;
  to: Vec3;
  /** Seconds spent stopped at each end. */
  rest: number;
  /** What it does while stopped. */
  pastime: MochiActivity;
  offset?: number;
  /** The way it faces if it never walks. 0 faces +x. */
  facing?: number;
}

export interface Step {
  position: Vec3;
  /** 0 faces +x. */
  heading: number;
  activity: MochiActivity;
}

/** World units per second. */
export const WALK_SPEED = 0.45;

/** Where a guinea pig walking back and forth along its route is at `time` seconds. */
export function stroll({ from, to, rest, pastime, offset = 0, facing = 0 }: Route, time: number): Step {
  const length = Math.hypot(to[0] - from[0], to[2] - from[2]);
  const walk = length / WALK_SPEED;
  const leg = walk + rest;
  const t = (((time + offset) % (2 * leg)) + 2 * leg) % (2 * leg);
  const returning = t >= leg;
  const into = t % leg;
  const [start, end] = returning ? [to, from] : [from, to];
  const along = walk ? Math.min(1, into / walk) : 1;
  return {
    position: [start[0] + (end[0] - start[0]) * along, start[1], start[2] + (end[2] - start[2]) * along],
    heading: walk ? Math.atan2(-(end[2] - start[2]), end[0] - start[0]) : facing,
    activity: into < walk ? 'walk' : pastime,
  };
}
