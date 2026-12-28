import { describe, expect, it } from 'vitest';
import { LENGTH, REST, SKY_HEIGHT, journeyAt, restingAt } from './journey';

/** A hundred steps to a screen of scrolling. */
const steps = Math.round(LENGTH * 100);
const samples = Array.from({ length: steps + 1 }, (_, i) => journeyAt(i / steps));

describe('journeyAt', () => {
  it('goes through the stages in order', () => {
    const stages = samples.map((frame) => frame.stage);
    expect(stages.filter((stage, i) => stage !== stages[i - 1])).toEqual([
      'sky',
      'descent',
      'reveal',
      'library',
      'to-train-station',
      'train-station',
      'to-workstation',
      'workstation',
      'to-restaurant',
      'restaurant',
      'to-post-office',
      'post-office',
      'thank-you',
    ]);
  });

  it('starts high in the sky and only ever comes down to the library', () => {
    const descent = samples.slice(0, 600);
    expect(descent[0].camera[1]).toBe(SKY_HEIGHT);
    descent.slice(1).forEach((frame, i) => expect(frame.camera[1]).toBeLessThanOrEqual(descent[i].camera[1] + 1e-9));
    expect(descent.at(-1)!.camera[1]).toBeLessThan(5);
  });

  it.each([
    [0, [0, 100, 90], [0, 99.5, 0]],
    [1.2, [0, 90.3403, 89], [0, 76.0367, 0]],
    [3.6, [-2.4257, 47.0618, 69.8152], [-0.6064, 1, -14.6347]],
    [4.5, [1.5, 30.3149, 50.8902], [-0.5, 1.5, -10.5863]],
    [6, [2.4, 4.2, 12.8], [0, 1.7, -0.6]],
    [8.6, [-6.5, 10.9, 10.4], [-5.4, 5, -15]],
    [11.2, [-17.6, 9.1, -9.5], [-20.7, 7, -25.7]],
    [13.9, [8, 10.5, 24], [13, 2.5, -5]],
    [15, [16.8, 4.6, 13.4], [20.1, 2.1, -2.6]],
    [17.6, [10.5, 16.5, 2], [8.5, 7.5, -25]],
    [18.7, [4.2, 11.9, -4], [6.8, 7.7, -27]],
  ])('keeps the approved way to the post office at %s screens', (screens, camera, target) => {
    const frame = journeyAt(screens / LENGTH);
    frame.camera.forEach((v, axis) => expect(v).toBeCloseTo(camera[axis], 3));
    frame.target.forEach((v, axis) => expect(v).toBeCloseTo(target[axis], 3));
  });

  it('never jumps', () => {
    samples.slice(1).forEach((frame, i) => {
      const step = Math.hypot(...frame.camera.map((v, axis) => v - samples[i].camera[axis]));
      expect(step).toBeLessThan(0.5);
    });
  });

  it('holds still at the end', () => {
    expect(journeyAt((LENGTH - 0.4) / LENGTH).camera).toEqual(journeyAt(1).camera);
  });

  it('clamps progress outside 0 to 1', () => {
    expect(journeyAt(-2)).toEqual(journeyAt(0));
    expect(journeyAt(3)).toEqual(journeyAt(1));
    expect(journeyAt(Number.NaN)).toEqual(journeyAt(0));
  });
});

describe('restingAt', () => {
  it('shows one still view per stage', () => {
    const frames = Array.from({ length: 101 }, (_, i) => restingAt(i / 100));
    expect(new Set(frames.map((frame) => frame.camera.join())).size).toBe(13);
    frames.forEach((frame, i) => expect(frame.stage).toBe(journeyAt(i / 100).stage));
  });

  it('rests each stage inside that stage', () => {
    Object.entries(REST).forEach(([stage, progress]) => expect(journeyAt(progress).stage).toBe(stage));
  });
});
