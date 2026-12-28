import { describe, expect, it } from 'vitest';
import { LOTS, RAILWAY, TERRACES, isClear, planTown } from './town-plan';

describe('planTown', () => {
  const { houses, trees } = planTown();

  it('fills a large town the same way every time', () => {
    expect(houses.length).toBeGreaterThan(90);
    expect(planTown()).toEqual({ houses, trees });
  });

  it('keeps the five places clear', () => {
    for (const { at } of [...houses, ...trees]) {
      for (const lot of Object.values(LOTS)) {
        const inside = Math.abs(at[0] - lot.at[0]) < lot.width / 2 && Math.abs(at[2] - lot.at[2]) < lot.depth / 2;
        expect(inside).toBe(false);
      }
    }
  });

  it('clears the station, workstation and railway without moving anything else', () => {
    expect([...houses, ...trees].every(isClear)).toBe(true);
    // The last house and tree planned at first show that no random number changed before them.
    expect([houses.length, trees.length]).toEqual([91, 23]);
    expect(houses).toContainEqual(expect.objectContaining({ at: [20.70243761213497, 7.5, -39.11053917910904], wall: '#cfe0b8', door: '#8a5634' }));
    expect(trees).toContainEqual(expect.objectContaining({ at: [7.292214928474279, 7.5, -38.91402440234087] }));
  });

  it('leaves the track in full view', () => {
    const beside = houses.filter(({ at }) => at[1] === RAILWAY.y);
    expect(beside.length).toBeGreaterThan(5);
    for (const { at } of beside) expect(at[2]).toBeLessThan(RAILWAY.z);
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
