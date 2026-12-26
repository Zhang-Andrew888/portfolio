import { describe, it, expect } from 'vitest';
import { REST_POSE, activityPose, idlePose } from './idle';
import type { PiggieActivity } from './behavior';

const times = Array.from({ length: 400 }, (_, index) => index * 0.05);

describe('idlePose', () => {
  it('breathes gently: the body never changes height by more than a few percent', () => {
    for (const time of times) {
      expect(Math.abs(idlePose(time, 0).breath - 1)).toBeLessThanOrEqual(0.03);
    }
    const breaths = times.map((time) => idlePose(time, 0).breath);
    expect(Math.max(...breaths)).toBeGreaterThan(1);
    expect(Math.min(...breaths)).toBeLessThan(1);
  });

  it('twitches an ear only occasionally', () => {
    const twitching = times.filter((time) => {
      const pose = idlePose(time, 0);
      return pose.leftEar !== 0 || pose.rightEar !== 0;
    });
    expect(twitching.length).toBeGreaterThan(0);
    expect(twitching.length).toBeLessThan(times.length / 4);
  });

  it('twitches one ear at a time, and alternates between them', () => {
    const sides = new Set<string>();
    for (const time of times) {
      const { leftEar, rightEar } = idlePose(time, 0);
      expect(leftEar === 0 || rightEar === 0).toBe(true);
      if (leftEar !== 0) sides.add('left');
      if (rightEar !== 0) sides.add('right');
    }
    expect(sides).toEqual(new Set(['left', 'right']));
  });

  it('is repeatable', () => {
    expect(idlePose(12.3, 2.1)).toEqual(idlePose(12.3, 2.1));
  });

  it('moves two Piggies out of step with different seeds', () => {
    expect(idlePose(1, 0).breath).not.toBe(idlePose(1, 2.1).breath);
  });

  it('rests with no ear tilt and a body at full height', () => {
    expect(REST_POSE).toEqual({
      breath: 1, leftEar: 0, rightEar: 0, eyeHeight: 1, bodyY: 0, headDip: 0,
    });
  });
});

describe('activityPose', () => {
  it('keeps the existing breathing and ear twitches while idle', () => {
    for (const time of times) {
      expect(activityPose('idle', time, 2.1)).toEqual(idlePose(time, 2.1));
    }
  });

  it('dips the head a few times while munching, then pauses', () => {
    const dips = Array.from({ length: 401 }, (_, index) =>
      activityPose('munch', index / 100, 0).headDip,
    );
    const peaks = dips.filter((dip, index) => dip > dips[index - 1] && dip > dips[index + 1]);
    expect(peaks.length).toBeGreaterThanOrEqual(2);
    expect(peaks.length).toBeLessThanOrEqual(4);
    expect(Math.max(...dips)).toBeGreaterThan(0.1);
    expect(dips.slice(300).every((dip) => dip === 0)).toBe(true);
  });

  it('settles lower with closed eyes and slower breathing while napping', () => {
    for (const time of times) {
      const pose = activityPose('nap', time, 0);
      expect(pose.bodyY).toBeLessThan(-0.05);
      expect(pose.eyeHeight).toBeLessThanOrEqual(0.1);
      expect(pose.breath).toBeCloseTo(idlePose(time / 1.8, 0).breath);
      expect(pose.leftEar).toBe(0);
      expect(pose.rightEar).toBe(0);
    }
    expect(activityPose('nap', 1, 0).breath).not.toBe(idlePose(1, 0).breath);
  });

  it('bobs gently while walking without closing the eyes or dipping the head', () => {
    const poses = times.map((time) => activityPose('walk', time, 0));
    expect(Math.max(...poses.map(({ bodyY }) => bodyY)) -
      Math.min(...poses.map(({ bodyY }) => bodyY))).toBeGreaterThan(0.02);
    for (const pose of poses) {
      expect(pose.eyeHeight).toBe(1);
      expect(pose.headDip).toBe(0);
    }
  });

  it.each<PiggieActivity>(['idle', 'walk', 'munch', 'nap'])(
    'keeps %s poses repeatable, continuous and small over ten minutes',
    (activity) => {
      for (const seed of [0, 2.1, 77]) {
        let previous = activityPose(activity, 0, seed);
        let finite = true;
        let maxStep = 0;
        let maxBreath = 0;
        let minBodyY = Infinity;
        let maxBodyY = -Infinity;
        let minHeadDip = Infinity;
        let maxHeadDip = -Infinity;
        let minEyeHeight = Infinity;
        let maxEyeHeight = -Infinity;
        for (let frame = 1; frame <= 600 * 60; frame++) {
          const pose = activityPose(activity, frame / 60, seed);
          if (frame % 600 === 0) {
            expect(pose).toEqual(activityPose(activity, frame / 60, seed));
          }
          for (const key of Object.keys(pose) as (keyof typeof pose)[]) {
            finite = Number.isFinite(pose[key]) && finite;
            maxStep = Math.max(maxStep, Math.abs(pose[key] - previous[key]));
          }
          maxBreath = Math.max(maxBreath, Math.abs(pose.breath - 1));
          minBodyY = Math.min(minBodyY, pose.bodyY);
          maxBodyY = Math.max(maxBodyY, pose.bodyY);
          minHeadDip = Math.min(minHeadDip, pose.headDip);
          maxHeadDip = Math.max(maxHeadDip, pose.headDip);
          minEyeHeight = Math.min(minEyeHeight, pose.eyeHeight);
          maxEyeHeight = Math.max(maxEyeHeight, pose.eyeHeight);
          previous = pose;
        }
        expect(finite).toBe(true);
        expect(maxStep).toBeLessThan(0.22);
        expect(maxBreath).toBeLessThanOrEqual(0.03);
        expect(minBodyY).toBeGreaterThanOrEqual(-0.12);
        expect(maxBodyY).toBeLessThanOrEqual(0.03);
        expect(minHeadDip).toBeGreaterThanOrEqual(0);
        expect(maxHeadDip).toBeLessThanOrEqual(0.2);
        expect(minEyeHeight).toBeGreaterThan(0);
        expect(maxEyeHeight).toBeLessThanOrEqual(1);
      }
    },
  );

  it.each<PiggieActivity>(['idle', 'walk', 'munch', 'nap'])(
    'offsets %s motion between Piggies',
    (activity) => {
      expect(activityPose(activity, 1, 0)).not.toEqual(activityPose(activity, 1, 2.1));
    },
  );
});
