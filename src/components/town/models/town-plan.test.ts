import { describe, expect, it } from 'vitest';
import { LOTS, TERRACES, planTown } from './town-plan';

describe('planTown', () => {
  const { houses, trees } = planTown();

  it('fills a large town the same way every time', () => {
    expect(houses.length).toBeGreaterThan(90);
    expect(planTown()).toEqual({ houses, trees });
  });

  it('keeps the four places clear', () => {
    for (const { at } of [...houses, ...trees]) {
      for (const lot of Object.values(LOTS)) {
        const inside = Math.abs(at[0] - lot.at[0]) < lot.width / 2 && Math.abs(at[2] - lot.at[2]) < lot.depth / 2;
        expect(inside).toBe(false);
      }
    }
  });

  it('stands everything on a terrace', () => {
    for (const { at } of [...houses, ...trees]) {
      const terrace = TERRACES.find((step) => step.top === at[1])!;
      expect(Math.abs(at[0])).toBeLessThan(terrace.half);
      expect(at[2]).toBeLessThan(terrace.front);
      expect(at[2]).toBeGreaterThan(terrace.back);
    }
  });
});
