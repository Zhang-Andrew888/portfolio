import type { Group } from 'three';

export interface WheekPose {
  readonly flag: number;
}

export const NEUTRAL: WheekPose = Object.freeze({ flag: 0 });

const MIN_GAP = 5;
const MAX_GAP = 7;
const MEAN_GAP = (MIN_GAP + MAX_GAP) / 2;
const WIGGLE_SECONDS = 0.7;
const WIGGLE_ANGLE = 0.9;

function mix(seed: number, cycle: number): number {
  let hash = 2166136261;
  for (const word of [Math.round(seed * 1_000_000) | 0, cycle | 0, 0x9e3779b9]) {
    hash ^= word >>> 0;
    hash = Math.imul(hash, 16777619);
  }
  hash ^= hash >>> 16;
  hash = Math.imul(hash, 0x7feb352d);
  hash ^= hash >>> 15;
  return (hash >>> 0) / 0xffffffff;
}

function offset(seed: number, cycle: number): number {
  return mix(seed, cycle) - 0.5;
}

function onsetAt(seed: number, cycle: number): number {
  return MEAN_GAP * (cycle + 1) + offset(seed, cycle);
}

function cycleAt(seconds: number, seed: number): number {
  let cycle = Math.max(0, Math.floor(seconds / MEAN_GAP) - 1);
  while (cycle > 0 && onsetAt(seed, cycle) > seconds) cycle -= 1;
  while (onsetAt(seed, cycle + 1) <= seconds) cycle += 1;
  return cycle;
}

function wiggle(progress: number): number {
  const envelope = Math.sin(progress * Math.PI);
  const flap = 0.55 + 0.45 * Math.sin(progress * 4 * Math.PI - Math.PI / 2);
  return WIGGLE_ANGLE * envelope * flap;
}

/** Returns a repeatable flag wiggle: still and down, then a brief lift every 5 to 7 seconds. */
export function pose(seconds: number, seed: number): WheekPose {
  if (seconds < onsetAt(seed, 0)) return { flag: 0 };
  const local = seconds - onsetAt(seed, cycleAt(seconds, seed));
  if (local < WIGGLE_SECONDS) return { flag: wiggle(local / WIGGLE_SECONDS) };
  return { flag: 0 };
}

/** Applies an absolute flag angle; the stage owns the enclosing pop-up transform. */
export function applyPose(group: Group, current: WheekPose): void {
  const flag = group.getObjectByName('flag');
  if (flag) flag.rotation.z = current.flag;
}
