import type { Group } from 'three';
import { STRAND_COUNT } from './model';

export interface HayLoftPose {
  /** Sway of each top hay strand around its base, in radians, indexed like `strand-<index>`. */
  readonly sway: readonly number[];
}

/** Seconds for one full sway of every strand. */
export const CYCLE_SECONDS = 3;
/** Largest sway of any strand away from upright, in radians. */
export const SWAY_RADIANS = 0.12;

const PHASE_STEP = 2.4;

export const NEUTRAL: HayLoftPose = Object.freeze({ sway: Object.freeze(Array.from({ length: STRAND_COUNT }, () => 0)) });

/** Returns a repeatable 3-second sway in which each strand runs a fixed phase behind its neighbor, so none move in step. */
export function pose(seconds: number, seed: number): HayLoftPose {
  return {
    sway: Array.from({ length: STRAND_COUNT }, (_, strand) => (
      SWAY_RADIANS * Math.sin(seconds / CYCLE_SECONDS * Math.PI * 2 + seed + strand * PHASE_STEP)
    )),
  };
}

/** Applies an absolute sway to each strand; the stage owns the enclosing pop-up transform. */
export function applyPose(group: Group, current: HayLoftPose): void {
  current.sway.forEach((angle, strand) => {
    const part = group.getObjectByName(`strand-${strand}`);
    if (part) part.rotation.z = angle;
  });
}
