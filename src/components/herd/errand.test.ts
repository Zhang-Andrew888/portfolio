import { describe, expect, it } from 'vitest';
import { containPiggie, type PiggieBehavior } from './behavior';
import { SNIFF_SECONDS, startErrand, stepErrand, type Errand } from './errand';

const floor = { width: 16, depth: 4 };
const home: PiggieBehavior = { position: [-6, 0, 0], heading: 0, activity: 'munch' };

function run(errand: Errand) {
  const activities: string[] = [];
  let last = stepErrand(errand, home, 1, 0);
  for (let frame = 0; frame < 2000 && last; frame++) {
    if (activities.at(-1) !== last.activity) activities.push(last.activity);
    last = stepErrand(errand, home, 1, 1 / 30);
  }
  return { activities, done: last === null };
}

describe('startErrand', () => {
  it('stops short of the spot so the nose lands on it', () => {
    const errand = startErrand(home, { x: -3, z: 0 }, -1, floor, 1);
    expect(errand.stop.x).toBeCloseTo(-4.2);
    expect(errand.stop.z).toBeCloseTo(0);
  });

  it('keeps each Piggie in its own half', () => {
    const errand = startErrand(home, { x: 7, z: 0 }, -1, floor, 1);
    expect(errand.stop).toEqual(containPiggie(errand.stop, -1, floor, 1));
    expect(errand.stop.x).toBeLessThan(0);
  });
});

describe('stepErrand', () => {
  it('trots over, sniffs, trots back to the plan and ends', () => {
    const { activities, done } = run(startErrand(home, { x: -3, z: 0.2 }, -1, floor, 1));
    expect(activities).toEqual(['walk', 'sniff', 'walk']);
    expect(done).toBe(true);
  });

  it('faces the spot while sniffing for the whole sniff', () => {
    const errand = startErrand(home, { x: -6.5, z: 0 }, -1, floor, 1);
    const pose = stepErrand(errand, home, 1, 0)!;
    expect(pose.activity).toBe('sniff');
    expect(Math.abs(pose.heading)).toBeCloseTo(Math.PI);
    expect(stepErrand(errand, home, 1, SNIFF_SECONDS - 0.01)?.activity).toBe('sniff');
  });
});
