import type { CageFloorSize } from '../stage/contracts';
import type { MochiActivity } from '../mochi/rig';
import { containPiggie, type PiggieBehavior, type Point } from './behavior';

/** World units per second at Piggie scale 1: a trot, well above the lingering walk. */
export const TROT_SPEED = 0.9;
export const SNIFF_SECONDS = 2.65;
/** How far the nose reaches ahead of a Piggie's position at scale 1. */
const NOSE_REACH = 1.2;

/** A walk the Visitor asked for: trot over, sniff, and trot back to the planned spot. */
export interface Errand {
  phase: 'out' | 'sniff' | 'back';
  x: number;
  z: number;
  heading: number;
  /** Where the body stops, so the nose ends up on the tapped spot. */
  stop: Point;
  spot: Point;
  sniffed: number;
}

export interface ErrandPose {
  position: readonly [number, number, number];
  heading: number;
  activity: MochiActivity;
}

const headingTo = (from: Point, to: Point, otherwise: number) =>
  Math.hypot(to.x - from.x, to.z - from.z) > 1e-9 ? Math.atan2(from.z - to.z, to.x - from.x) : otherwise;

export function startErrand(
  from: Pick<ErrandPose, 'position' | 'heading'>,
  spot: Point,
  side: -1 | 1,
  floor: CageFloorSize,
  scale: number,
): Errand {
  const [x, , z] = from.position;
  const distance = Math.hypot(spot.x - x, spot.z - z);
  const travel = distance === 0 ? 0 : Math.max(0, distance - NOSE_REACH * scale) / distance;
  const stop = containPiggie({ x: x + (spot.x - x) * travel, z: z + (spot.z - z) * travel }, side, floor, scale);
  return { phase: 'out', x, z, heading: from.heading, stop, spot, sniffed: 0 };
}

/** Advances the errand in place. Returns null once the Piggie is back on its plan. */
export function stepErrand(errand: Errand, home: PiggieBehavior, scale: number, seconds: number): ErrandPose | null {
  const pose = (activity: MochiActivity): ErrandPose =>
    ({ position: [errand.x, 0, errand.z], heading: errand.heading, activity });

  if (errand.phase === 'sniff') {
    errand.sniffed += seconds;
    if (errand.sniffed < SNIFF_SECONDS) return pose('sniff');
    errand.phase = 'back';
  }

  const goal = errand.phase === 'out' ? errand.stop : { x: home.position[0], z: home.position[2] };
  const dx = goal.x - errand.x;
  const dz = goal.z - errand.z;
  const distance = Math.hypot(dx, dz);
  const step = TROT_SPEED * scale * seconds;
  if (distance > step) {
    errand.heading = headingTo(errand, goal, errand.heading);
    errand.x += (dx / distance) * step;
    errand.z += (dz / distance) * step;
    return pose('walk');
  }
  if (errand.phase === 'back') return null;
  errand.x = goal.x;
  errand.z = goal.z;
  errand.heading = headingTo(errand, errand.spot, errand.heading);
  errand.phase = 'sniff';
  return pose('sniff');
}
