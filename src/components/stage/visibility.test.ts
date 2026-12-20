import { describe, expect, it } from 'vitest';
import { nextInView, visibleHeight } from './visibility';

describe('Section visibility', () => {
  it('enters at one third of the viewport, including tall Sections', () => {
    expect(nextInView(false, 299, 1800, 900)).toBe(false);
    expect(nextInView(false, 300, 1800, 900)).toBe(true);
    expect(nextInView(false, 900, 1800, 900)).toBe(true);
  });

  it('leaves only below one tenth and preserves the gap', () => {
    expect(nextInView(true, 90, 1800, 900)).toBe(true);
    expect(nextInView(true, 89, 1800, 900)).toBe(false);
    expect(nextInView(true, 200, 1800, 900)).toBe(true);
    expect(nextInView(false, 200, 1800, 900)).toBe(false);
  });

  it('enters when a short Section is fully visible', () => {
    expect(nextInView(false, 199, 200, 900)).toBe(false);
    expect(nextInView(false, 200, 200, 900)).toBe(true);
    expect(nextInView(false, 0, 0, 900)).toBe(false);
    expect(nextInView(false, 0, 200, 0)).toBe(false);
  });

  it('keeps a fully visible Section shorter than one tenth in view until clipped', () => {
    let inView = false;
    for (let frame = 0; frame < 5; frame++) {
      inView = nextInView(inView, 80, 80, 900);
      expect(inView).toBe(true);
    }
    inView = nextInView(inView, 79, 80, 900);
    expect(inView).toBe(false);
    expect(nextInView(inView, 79, 80, 900)).toBe(false);
    expect(nextInView(inView, 80, 80, 900)).toBe(true);
  });

  it.each([
    [-100, 200, 200], [700, 1000, 200], [-100, 1000, 900],
    [100, 300, 200], [-300, -100, 0], [1000, 1200, 0],
    [100, 100, 0],
  ])('clips a Section from %i to %i to %i visible pixels', (top, bottom, expected) => {
    expect(visibleHeight({ top, bottom }, 900)).toBe(expected);
  });
});
