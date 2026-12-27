import { describe, expect, it } from 'vitest';
import { SKY_HEIGHT, journeyAt, restingAt } from './journey';

const samples = Array.from({ length: 1001 }, (_, i) => journeyAt(i / 1000));

describe('journeyAt', () => {
  it('goes through the stages in order', () => {
    const stages = samples.map((frame) => frame.stage);
    expect(stages.filter((stage, i) => stage !== stages[i - 1])).toEqual(['sky', 'descent', 'reveal', 'library']);
  });

  it('starts high in the sky and only ever comes down', () => {
    expect(samples[0].camera[1]).toBe(SKY_HEIGHT);
    samples.slice(1).forEach((frame, i) => expect(frame.camera[1]).toBeLessThanOrEqual(samples[i].camera[1] + 1e-9));
    expect(samples[1000].camera[1]).toBeLessThan(5);
  });

  it('never jumps', () => {
    samples.slice(1).forEach((frame, i) => {
      const step = Math.hypot(...frame.camera.map((v, axis) => v - samples[i].camera[axis]));
      expect(step).toBeLessThan(0.5);
    });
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
    expect(new Set(frames.map((frame) => frame.camera.join())).size).toBe(4);
    frames.forEach((frame, i) => expect(frame.stage).toBe(journeyAt(i / 100).stage));
  });
});
