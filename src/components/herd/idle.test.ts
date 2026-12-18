import { describe, it, expect } from 'vitest';
import { REST_POSE, idlePose } from './idle';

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
    expect(REST_POSE).toEqual({ breath: 1, leftEar: 0, rightEar: 0, eyeHeight: 1 });
  });

  it('slows the idle cycle and half closes eyes at Night', () => {
    const daytime = idlePose(1, 0);
    const nightAtScaledTime = idlePose(1.8, 0, true);
    expect(nightAtScaledTime.breath).toBe(daytime.breath);
    expect(nightAtScaledTime.leftEar).toBe(daytime.leftEar);
    expect(nightAtScaledTime.rightEar).toBe(daytime.rightEar);
    expect(idlePose(1, 0, true).breath).not.toBe(daytime.breath);
    expect(idlePose(1, 0, true).eyeHeight).toBe(0.48);
  });
});
