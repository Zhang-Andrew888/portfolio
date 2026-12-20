import { describe, expect, it } from 'vitest';
import { Box3, Vector3 } from 'three';
import { PROP_UNIT_BOX } from '../../stage/contracts';
import { createModel } from './model';
import { NEUTRAL, applyPose, pose } from './motion';

const cycle = 3.5;
const frame = 1 / 60;

describe('Home Cage Prop motion', () => {
  it.each([0, 1, -7, 42, 0.375])('stays inside the unit box for two cycles with seed %s', (seed) => {
    const house = createModel();
    const box = new Box3(new Vector3(...PROP_UNIT_BOX.min), new Vector3(...PROP_UNIT_BOX.max));
    applyPose(house, NEUTRAL);
    const height = new Box3().setFromObject(house).getSize(new Vector3()).y;
    expect(box.containsBox(new Box3().setFromObject(house))).toBe(true);
    let min = Infinity;
    let max = -Infinity;
    for (let index = 0; index <= 420; index++) {
      const current = pose(index * frame, seed);
      applyPose(house, current);
      expect(box.containsBox(new Box3().setFromObject(house))).toBe(true);
      min = Math.min(min, current.y);
      max = Math.max(max, current.y);
      expect(current).toEqual(pose(index * frame, seed));
      expect(pose(index * frame + cycle, seed).y).toBeCloseTo(current.y, 12);
      expect(Math.abs(pose((index + 1) * frame, seed).y - current.y)).toBeLessThanOrEqual(0.02 * height * Math.PI * frame / cycle + 1e-10);
    }
    expect(min).toBeGreaterThanOrEqual(0);
    expect((max - min) / height).toBeCloseTo(0.02, 3);
    expect(Math.abs(pose(cycle + frame / 2, seed).y - pose(cycle - frame / 2, seed).y)).toBeLessThanOrEqual(0.02 * height * Math.PI * frame / cycle + 1e-10);
  });

  it('has exact bounded extremes and seed-dependent phase', () => {
    expect(pose(0, 0)).toEqual(NEUTRAL);
    expect(pose(cycle / 2, 0).y).toBeCloseTo(0.016, 12);
    expect(pose(0, 1)).not.toEqual(pose(0, 0));
    const house = createModel();
    const box = new Box3(new Vector3(...PROP_UNIT_BOX.min), new Vector3(...PROP_UNIT_BOX.max));
    for (const seconds of [0, cycle / 2]) {
      applyPose(house, pose(seconds, 0));
      expect(box.containsBox(new Box3().setFromObject(house))).toBe(true);
    }
  });

  it('applies absolute poses without drift and restores the neutral pose', () => {
    const house = createModel();
    const initial = new Box3().setFromObject(house);
    const current = pose(1.25, 3);
    applyPose(house, current);
    const once = new Box3().setFromObject(house);
    applyPose(house, current);
    expect(new Box3().setFromObject(house)).toEqual(once);
    applyPose(house, NEUTRAL);
    expect(new Box3().setFromObject(house)).toEqual(initial);
  });
});
