import type { Group } from 'three';

export interface WheekPose {
  readonly flag: number;
}

export const NEUTRAL: WheekPose = Object.freeze({ flag: 0 });

const MIN_GAP = 5;
const MAX_GAP = 7;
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

function gap(seed: number, cycle: number): number {
  return MIN_GAP + (MAX_GAP - MIN_GAP) * mix(seed, cycle);
}

function wiggle(progress: number): number {
  const envelope = Math.sin(progress * Math.PI);
  const flap = 0.55 + 0.45 * Math.sin(progress * 4 * Math.PI - Math.PI / 2);
  return WIGGLE_ANGLE * envelope * flap;
}

const onsetsBySeed = new Map<number, number[]>();

function onsetAt(seed: number, cycle: number): number {
  let onsets = onsetsBySeed.get(seed);
  if (!onsets) {
    onsets = [];
    onsetsBySeed.set(seed, onsets);
  }
  while (onsets.length <= cycle) {
    const previous = onsets.length === 0 ? 0 : onsets[onsets.length - 1];
    onsets.push(previous + gap(seed, onsets.length));
  }
  return onsets[cycle];
}

function cycleAt(seconds: number, seed: number): number {
  let low = 0;
  let high = Math.max(0, Math.ceil(seconds / MIN_GAP));
  while (onsetAt(seed, high) <= seconds) high += 1;
  while (low < high) {
    const mid = Math.ceil((low + high) / 2);
    if (onsetAt(seed, mid) <= seconds) low = mid;
    else high = mid - 1;
  }
  return low;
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
