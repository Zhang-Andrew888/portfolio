import { describe, expect, it } from 'vitest';
import { nextLeg, WALK_MS } from './progress';

describe('nextLeg', () => {
  it('only reaches 100% once the town is drawn', () => {
    expect(nextLeg('start', 0, 0).to).toBeLessThan(100);
    expect(nextLeg('page', 10, 100).to).toBeLessThan(100);
    expect(nextLeg('code', 40, 500).to).toBeLessThan(100);
    expect(nextLeg('drawn', 60, 900).to).toBe(100);
  });

  it('fills the whole walk when the town is quick', () => {
    expect(600 + nextLeg('drawn', 25, 600).duration).toBe(WALK_MS);
  });

  it('finishes promptly when the town was slow', () => {
    const { duration } = nextLeg('drawn', 95, 9000);
    expect(duration).toBeGreaterThan(0);
    expect(duration).toBeLessThan(200);
  });
});
