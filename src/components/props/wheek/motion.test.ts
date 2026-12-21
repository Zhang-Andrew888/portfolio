import { describe, expect, it } from 'vitest';
import { Box3, Vector3 } from 'three';
import { PROP_UNIT_BOX } from '../../stage/contracts';
import { createModel } from './model';
import { NEUTRAL, applyPose, pose } from './motion';

const frame = 1 / 60;
const twoCycles = 14;

function unitBox(): Box3 {
  return new Box3(new Vector3(...PROP_UNIT_BOX.min), new Vector3(...PROP_UNIT_BOX.max));
}

function isMoving(seconds: number, seed: number): boolean {
  return Math.abs(pose(seconds, seed).flag - NEUTRAL.flag) > 1e-8;
}

function onsetAfter(start: number, end: number, seed: number): number {
  let low = start;
  let high = end;
  for (let step = 0; step < 40; step++) {
    const mid = (low + high) / 2;
    if (isMoving(mid, seed)) high = mid;
    else low = mid;
  }
  return high;
}

function wiggleOnsets(seed: number, duration: number, start = 0): number[] {
  const onsets: number[] = [];
  const sample = 1 / 60;
  let wasMoving = isMoving(start, seed);
  for (let time = start + sample; time <= duration; time += sample) {
    const moving = isMoving(time, seed);
    if (moving && !wasMoving) onsets.push(onsetAfter(time - sample, time, seed));
    wasMoving = moving;
  }
  return onsets;
}

describe('Wheek at Me Cage Prop motion', () => {
  it.each([0, 1, -7, 42, 0.375])('stays inside the unit box for two cycles with seed %s', (seed) => {
    const mailbox = createModel();
    const box = unitBox();
    applyPose(mailbox, NEUTRAL);
    expect(box.containsBox(new Box3().setFromObject(mailbox))).toBe(true);
    let min = Infinity;
    let max = -Infinity;
    for (let index = 0; index <= twoCycles / frame; index++) {
      const current = pose(index * frame, seed);
      applyPose(mailbox, current);
      expect(box.containsBox(new Box3().setFromObject(mailbox))).toBe(true);
      min = Math.min(min, current.flag);
      max = Math.max(max, current.flag);
      expect(current).toEqual(pose(index * frame, seed));
    }
    expect(max).toBeGreaterThan(min);
    applyPose(mailbox, { flag: min });
    expect(box.containsBox(new Box3().setFromObject(mailbox))).toBe(true);
    applyPose(mailbox, { flag: max });
    expect(box.containsBox(new Box3().setFromObject(mailbox))).toBe(true);
  });

  it.each([0, 1, -7, 42, 0.375])('is continuous at 60 Hz, including cycle boundaries, with seed %s', (seed) => {
    const samples = [];
    for (let index = 0; index <= twoCycles / frame; index++) samples.push(pose(index * frame, seed).flag);
    const range = Math.max(...samples) - Math.min(...samples);
    expect(range).toBeGreaterThan(0.15);
    const maxStep = range * 0.35;
    for (let index = 0; index < samples.length - 1; index++) {
      expect(Math.abs(samples[index + 1] - samples[index])).toBeLessThanOrEqual(maxStep);
    }
    const onsets = wiggleOnsets(seed, twoCycles);
    expect(onsets.length).toBeGreaterThanOrEqual(2);
    for (const onset of onsets) {
      expect(Math.abs(pose(onset + frame / 2, seed).flag - pose(onset - frame / 2, seed).flag)).toBeLessThanOrEqual(maxStep);
    }
  });

  it('returns identical poses for the same arguments and rests with the flag down', () => {
    expect(pose(0, 0)).toEqual(NEUTRAL);
    expect(NEUTRAL.flag).toBe(0);
    for (const seconds of [0, 1.25, 6.5, 19, 120]) {
      expect(pose(seconds, 3)).toEqual(pose(seconds, 3));
    }
    expect(pose(0, 1)).toEqual(NEUTRAL);
  });

  it('keeps every gap between wiggles between 5 and 7 seconds over 10 simulated minutes', () => {
    for (const seed of [0, 1, -7, 42, 0.375]) {
      const onsets = wiggleOnsets(seed, 600);
      expect(onsets.length).toBeGreaterThan(80);
      for (let index = 1; index < onsets.length; index++) {
        const gap = onsets[index] - onsets[index - 1];
        expect(gap).toBeGreaterThanOrEqual(5);
        expect(gap).toBeLessThanOrEqual(7);
      }
    }
  });

  it('varies wiggle intervals by seed and by cycle, while remaining repeatable', () => {
    const seeds = [0, 1, -7, 42, 0.375];
    const schedules = seeds.map((seed) => wiggleOnsets(seed, 90));
    for (const onsets of schedules) {
      expect(onsets.length).toBeGreaterThan(8);
      const gaps = onsets.slice(1).map((onset, index) => onset - onsets[index]);
      expect(new Set(gaps.map((gap) => gap.toFixed(6))).size).toBeGreaterThan(1);
      expect(gaps.every((gap) => gap >= 5 && gap <= 7)).toBe(true);
    }
    expect(schedules[0]).not.toEqual(schedules[1]);
    expect(schedules[1]).not.toEqual(schedules[2]);
    expect(wiggleOnsets(1, 90)).toEqual(schedules[1]);
  });

  it('holds the flag down and still between wiggles', () => {
    const seed = 4;
    const onsets = wiggleOnsets(seed, 40);
    expect(onsets.length).toBeGreaterThan(3);
    for (let index = 1; index < onsets.length; index++) {
      const stillAt = (onsets[index - 1] + onsets[index]) / 2;
      expect(pose(stillAt, seed)).toEqual(NEUTRAL);
      expect(pose(stillAt + 0.2, seed)).toEqual(NEUTRAL);
    }
  });

  it('keeps wiggling on the same 5 to 7 second gaps after a long-lived visit', () => {
    const seed = 1;
    const late = 70_002;
    const onsets = wiggleOnsets(seed, late + 21, late);
    expect(onsets.length).toBeGreaterThanOrEqual(2);
    for (let index = 1; index < onsets.length; index++) {
      const gap = onsets[index] - onsets[index - 1];
      expect(gap).toBeGreaterThanOrEqual(5);
      expect(gap).toBeLessThanOrEqual(7);
    }
    expect(pose(late, seed)).toEqual(pose(late, seed));
    expect(onsets.some((onset) => Math.abs(pose(onset + 0.2, seed).flag) > 1e-8)).toBe(true);
  });

  it('answers a large time jump with the same bounded 5 to 7 second schedule', () => {
    const seed = 3;
    const year = 365.25 * 24 * 3600;
    expect(pose(year, seed)).toEqual(pose(year, seed));
    const onsets = wiggleOnsets(seed, year + 21, year);
    expect(onsets.length).toBeGreaterThanOrEqual(2);
    const gaps = onsets.slice(1).map((onset, index) => onset - onsets[index]);
    expect(gaps.every((gap) => gap >= 5 && gap <= 7)).toBe(true);
    expect(new Set(gaps.map((gap) => gap.toFixed(6))).size).toBeGreaterThan(1);
    expect(onsets.some((onset) => Math.abs(pose(onset + 0.2, seed).flag) > 1e-8)).toBe(true);
  });

  it('applies absolute poses without drift and restores the neutral pose', () => {
    const mailbox = createModel();
    const initial = new Box3().setFromObject(mailbox);
    const current = pose(6.2, 3);
    applyPose(mailbox, current);
    const once = new Box3().setFromObject(mailbox);
    applyPose(mailbox, current);
    expect(new Box3().setFromObject(mailbox)).toEqual(once);
    applyPose(mailbox, NEUTRAL);
    expect(new Box3().setFromObject(mailbox)).toEqual(initial);
  });
});
