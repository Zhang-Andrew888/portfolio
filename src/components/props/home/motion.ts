import type { Group } from 'three';

export interface HomePose {
  readonly y: number;
}

export const NEUTRAL: HomePose = Object.freeze({ y: 0 });

/** Returns a repeatable 3.5-second bob, rising about 2% of the house height. */
export function pose(seconds: number, seed: number): HomePose {
  return { y: 0.008 * (1 - Math.cos(seconds / 3.5 * Math.PI * 2 + seed)) };
}

/** Applies an absolute local bob; the stage owns the enclosing pop-up transform. */
export function applyPose(group: Group, current: HomePose): void {
  group.position.y = current.y;
}
