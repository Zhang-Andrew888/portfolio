import { describe, expect, it } from 'vitest';
import { STOP, trainAt } from './timetable';
import { RAILWAY } from './town-plan';

const seconds = Array.from({ length: 1521 }, (_, i) => i / 20);
const places = seconds.map(trainAt);

describe('trainAt', () => {
  it('starts at the station, where it stays when motion is off', () => {
    expect(trainAt(0)).toBe(STOP);
  });

  it('only ever moves left, except inside the tunnels', () => {
    places.slice(1).forEach((x, i) => {
      if (Math.abs(x) < RAILWAY.end) expect(x).toBeLessThanOrEqual(places[i]);
    });
  });

  it('never jumps where it can be seen', () => {
    places.slice(1).forEach((x, i) => {
      const hidden = Math.abs(x) > RAILWAY.end + 3 && Math.abs(places[i]) > RAILWAY.end + 3;
      if (!hidden) expect(Math.abs(x - places[i])).toBeLessThan(0.5);
    });
  });
});
