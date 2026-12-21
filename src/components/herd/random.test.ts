import { describe, expect, it } from 'vitest';
import { createRandom } from './random';

describe('createRandom', () => {
  it('repeats the same sequence for the same seed, including zero', () => {
    for (const seed of [0, 1, -1, 0xffffffff]) {
      const first = createRandom(seed);
      const second = createRandom(seed);
      const values = Array.from({ length: 1000 }, () => first());
      expect(values).toEqual(Array.from({ length: 1000 }, () => second()));
      expect(new Set(values).size).toBeGreaterThan(990);
    }
  });

  it('returns finite values in [0, 1), with a spread across the interval', () => {
    const random = createRandom(42);
    const values = Array.from({ length: 10000 }, () => random());
    expect(values.every((value) => Number.isFinite(value) && value >= 0 && value < 1)).toBe(true);
    expect(Math.min(...values)).toBeLessThan(0.01);
    expect(Math.max(...values)).toBeGreaterThan(0.99);
    expect(values.reduce((sum, value) => sum + value, 0) / values.length).toBeCloseTo(0.5, 1);
  });

  it('keeps independently seeded sequences separate', () => {
    const first = createRandom(1);
    const second = createRandom(2);
    const untouched = createRandom(2);
    for (let index = 0; index < 100; index++) first();
    expect(Array.from({ length: 100 }, () => second())).toEqual(
      Array.from({ length: 100 }, () => untouched()),
    );
    expect(createRandom(1)()).not.toBe(createRandom(2)());
  });
});
