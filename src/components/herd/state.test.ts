import { describe, expect, it } from 'vitest';
import { herdState } from './state';
import { ARRIVAL_SECONDS } from './behavior';

const visit = {
  motion: true,
  hasPaused: false,
  arrivedAt: null as number | null,
  now: 0,
};

describe('herdState', () => {
  it('reports away before the first arrival, then arriving, then lingering within 2 seconds', () => {
    expect(herdState({ ...visit, inView: false })).toBe('away');
    expect(herdState({ ...visit, inView: true })).toBe('arriving');
    expect(herdState({ ...visit, inView: true, arrivedAt: 0, now: 0 })).toBe('arriving');
    expect(herdState({
      ...visit, inView: true, arrivedAt: 0, now: ARRIVAL_SECONDS - 0.01,
    })).toBe('arriving');
    expect(herdState({
      ...visit, inView: true, arrivedAt: 0, now: ARRIVAL_SECONDS,
    })).toBe('lingering');
    expect(ARRIVAL_SECONDS).toBeLessThanOrEqual(2);
  });

  it.each([0, 0.4, ARRIVAL_SECONDS, 30])(
    'leaving at %s seconds gives paused, and returning gives lingering with no second arrival',
    (now) => {
      const arrived = { ...visit, arrivedAt: 0, now };
      expect(herdState({ ...arrived, inView: false })).toBe('paused');
      expect(herdState({ ...arrived, inView: true, hasPaused: true })).toBe('lingering');
      expect(herdState({ ...arrived, inView: false, hasPaused: true })).toBe('paused');
      expect(herdState({ ...arrived, inView: true, hasPaused: true })).toBe('lingering');
    },
  );

  it('returns lingering after an interrupted first arrival, using visit history', () => {
    const interrupted = {
      motion: true,
      inView: true,
      arrivedAt: 0,
      now: 0.4,
      hasPaused: true,
    };
    expect(herdState({ ...interrupted, inView: false, hasPaused: false })).toBe('paused');
    expect(herdState(interrupted)).toBe('lingering');
    expect(herdState({ ...interrupted, hasPaused: false })).toBe('arriving');
  });

  it('reports still under reduced motion for every visit history', () => {
    for (const inView of [false, true]) {
      for (const arrivedAt of [null, 0]) {
        for (const hasPaused of [false, true]) {
          expect(herdState({
            motion: false, inView, arrivedAt, now: 1, hasPaused,
          })).toBe('still');
        }
      }
    }
  });
});
