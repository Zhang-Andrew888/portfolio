import { describe, expect, it } from 'vitest';
import { WALK_SPEED, stroll, type Route } from './stroll';

const route: Route = { from: [0, 1, 0], to: [WALK_SPEED * 2, 1, 0], rest: 3, pastime: 'munch' };

describe('stroll', () => {
  it('walks there, stops, and walks back', () => {
    expect(stroll(route, 1)).toMatchObject({ position: [WALK_SPEED, 1, 0], heading: -0, activity: 'walk' });
    expect(stroll(route, 4)).toMatchObject({ position: route.to, activity: 'munch' });
    const back = stroll(route, 6);
    expect(back.position).toEqual([WALK_SPEED, 1, 0]);
    expect(Math.abs(back.heading)).toBeCloseTo(Math.PI);
  });

  it('faces the way it walks', () => {
    const north = stroll({ ...route, to: [0, 1, -2] }, 1);
    expect(north.heading).toBeCloseTo(Math.PI / 2);
  });

  it('repeats and never jumps', () => {
    let last = stroll(route, 0).position;
    for (let time = 0.05; time < 30; time += 0.05) {
      const { position } = stroll(route, time);
      expect(Math.abs(position[0] - last[0])).toBeLessThan(0.03);
      last = position;
    }
    expect(stroll(route, 10).position).toEqual(stroll(route, 0).position);
  });

  it('stays put when both ends are the same', () => {
    expect(stroll({ ...route, to: route.from, pastime: 'nap' }, 1)).toMatchObject({ position: route.from, activity: 'nap' });
  });
});
