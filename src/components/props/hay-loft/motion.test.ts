import { describe, expect, it } from 'vitest';
import { Box3, Vector3 } from 'three';
import { PROP_UNIT_BOX } from '../../stage/contracts';
import { STRAND_COUNT, createModel } from './model';
import { CYCLE_SECONDS, NEUTRAL, SWAY_RADIANS, applyPose, pose } from './motion';

const frame = 1 / 60;
const frames = Math.round(2 * CYCLE_SECONDS * 60);
const maxStep = SWAY_RADIANS * Math.PI * 2 * frame / CYCLE_SECONDS + 1e-10;

describe('Hay Loft Cage Prop motion', () => {
  it('rests in a neutral pose with one still sway per strand', () => {
    expect(NEUTRAL.sway).toHaveLength(STRAND_COUNT);
    expect(NEUTRAL.sway.every((angle) => angle === 0)).toBe(true);
    expect(Object.isFrozen(NEUTRAL)).toBe(true);
  });

  it.each([0, 1, -7, 42, 0.375])('stays inside the unit box for two cycles at 60 Hz with seed %s', (seed) => {
    const prop = createModel();
    const box = new Box3(new Vector3(...PROP_UNIT_BOX.min), new Vector3(...PROP_UNIT_BOX.max));
    applyPose(prop, NEUTRAL);
    expect(box.containsBox(new Box3().setFromObject(prop))).toBe(true);
    for (let index = 0; index <= frames; index++) {
      const current = pose(index * frame, seed);
      applyPose(prop, current);
      expect(box.containsBox(new Box3().setFromObject(prop))).toBe(true);
      expect(current).toEqual(pose(index * frame, seed));
    }
  });

  it('is continuous, including across the loop boundary, and repeats every cycle', () => {
    for (const seed of [0, 1, 42]) {
      for (let index = 0; index <= frames; index++) {
        const now = pose(index * frame, seed);
        const next = pose((index + 1) * frame, seed);
        now.sway.forEach((angle, strand) => {
          expect(Math.abs(next.sway[strand] - angle)).toBeLessThanOrEqual(maxStep);
          expect(pose(index * frame + CYCLE_SECONDS, seed).sway[strand]).toBeCloseTo(angle, 10);
        });
      }
    }
  });

  it('sways each strand within the bound and out of step with its neighbors', () => {
    let peak = 0;
    const apart = Array.from({ length: STRAND_COUNT - 1 }, () => 0);
    for (let index = 0; index <= frames; index++) {
      const current = pose(index * frame, 0).sway;
      current.forEach((angle, strand) => {
        peak = Math.max(peak, Math.abs(angle));
        if (strand > 0) apart[strand - 1] = Math.max(apart[strand - 1], Math.abs(angle - current[strand - 1]));
      });
    }
    expect(peak).toBeCloseTo(SWAY_RADIANS, 2);
    expect(peak).toBeLessThanOrEqual(SWAY_RADIANS + 1e-12);
    for (const gap of apart) expect(gap).toBeGreaterThan(SWAY_RADIANS * 0.5);
    expect(pose(0, 1)).not.toEqual(pose(0, 0));
  });

  it('applies absolute poses without drift and restores the neutral pose', () => {
    const prop = createModel();
    const initial = new Box3().setFromObject(prop);
    const current = pose(1.25, 3);
    applyPose(prop, current);
    const once = new Box3().setFromObject(prop);
    expect(once).not.toEqual(initial);
    applyPose(prop, current);
    expect(new Box3().setFromObject(prop)).toEqual(once);
    applyPose(prop, NEUTRAL);
    expect(new Box3().setFromObject(prop)).toEqual(initial);
  });
});
