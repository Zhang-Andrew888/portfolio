import { describe, expect, it } from 'vitest';
import type { CageFloorSize } from '../stage/contracts';
import { planHerd, PIGGIE_FOOTPRINT_RADIUS, HERD_EDGE_MARGIN, WALK_SPEED } from './behavior';

const floor: CageFloorSize = { width: 12, depth: 2.5 };

describe('planHerd', () => {
  it('returns exactly two Piggies with positions, headings and quiet initial activities', () => {
    const plan = planHerd(42, floor);
    const piggies = plan.at(0);
    expect(piggies).toHaveLength(2);
    expect(plan.scale).toBeGreaterThan(0);
    expect(plan.scale).toBeLessThanOrEqual(1);
    for (const piggie of piggies) {
      expect(piggie.position).toHaveLength(3);
      expect(piggie.position.every(Number.isFinite)).toBe(true);
      expect(piggie.position[1]).toBe(0);
      expect(Number.isFinite(piggie.heading)).toBe(true);
      expect(['munch', 'nap', 'idle']).toContain(piggie.activity);
    }
  });

  it('repeats results independently of sampling order and earlier returned values', () => {
    const first = planHerd(42, floor);
    const second = planHerd(42, floor);
    const expected = [0, 1.1, 7, 25.5, 600, 3600].map((time) => second.at(time));
    for (const time of [3600, 7, 0, 600, 25.5, 1.1]) first.at(time);
    expect([0, 1.1, 7, 25.5, 600, 3600].map((time) => first.at(time))).toEqual(expected);
    const sampled = first.at(25.5);
    Object.defineProperty(sampled[0], 'heading', { value: NaN });
    Object.defineProperty(sampled[0].position, '0', { value: Infinity });
    expect(first.at(25.5)).toEqual(second.at(25.5));
    expect(first.at(-1)).toEqual(first.at(0));
    expect(planHerd(43, floor).at(25.5)).not.toEqual(first.at(25.5));
  });

  it('keeps its floor size when the caller changes the original object', () => {
    const mutableFloor = { ...floor };
    const plan = planHerd(42, mutableFloor);
    mutableFloor.width = 100;
    mutableFloor.depth = 100;
    expect(plan.at(600)).toEqual(planHerd(42, floor).at(600));
  });

  it('reserves a scaled footprint, an edge margin and a body-width middle buffer', () => {
    for (const size of [floor, { width: 3.6 * 320 / 224, depth: 2.5 }]) {
      const plan = planHerd(42, size);
      const radius = PIGGIE_FOOTPRINT_RADIUS * plan.scale;
      const [left, right] = plan.at(0);
      expect(left.position[0] - radius).toBeGreaterThanOrEqual(-size.width / 2 + HERD_EDGE_MARGIN);
      expect(right.position[0] + radius).toBeLessThanOrEqual(size.width / 2 - HERD_EDGE_MARGIN);
      expect(left.position[0] + radius).toBeLessThanOrEqual(-radius);
      expect(right.position[0] - radius).toBeGreaterThanOrEqual(radius);
      expect(WALK_SPEED).toBeGreaterThan(0);
      expect(WALK_SPEED).toBeLessThanOrEqual(0.25);
    }
  });

  it.each([
    { width: 0, depth: 2.5 },
    { width: -10, depth: 2.5 },
    { width: 12, depth: 0.2 },
    { width: NaN, depth: 2.5 },
    { width: 12, depth: Infinity },
  ])('rejects a floor without finite space for both Piggies: %j', (size) => {
    expect(() => planHerd(42, size)).toThrow(RangeError);
  });

  it.each([NaN, Infinity, -Infinity])('rejects non-finite time %s without planning forever', (time) => {
    expect(() => planHerd(42, floor).at(time)).toThrow(RangeError);
  });

  it.each([320, 375, 480, 768, 1024, 1280, 1600, 1920])(
    'keeps the Herd calm and separated for 10 minutes at 60 Hz, 50 seeds, and %ipx',
    (width) => {
      // C3: four world units per floor height, with 5% horizontal camera margins.
      const size: CageFloorSize = { width: width / 224 * 4 * 0.9, depth: 2.5 };
      const frameSeconds = 1 / 60;
      for (let seed = 0; seed < 50; seed++) {
        const plan = planHerd(seed, size);
        const radius = plan.scale * PIGGIE_FOOTPRINT_RADIUS;
        let previous = plan.at(0);
        const pauseStarted = [0, 0];
        const activities = [new Set([previous[0].activity]), new Set([previous[1].activity])];
        let minClearance = Infinity;
        let maxStep = 0;
        let maxWalkError = 0;
        let maxHeadingError = 0;
        let maxPauseStep = 0;
        let minPause = Infinity;
        let maxPause = 0;
        let matchingActivities = 0;
        let completedPauses = 0;

        for (let frame = 1; frame <= 600 * 60; frame++) {
          const seconds = frame / 60;
          const current = plan.at(seconds);
          if (current[0].activity === current[1].activity) matchingActivities++;
          for (const index of [0, 1] as const) {
            const piggie = current[index];
            const before = previous[index];
            const [x, y, z] = piggie.position;
            const dx = x - before.position[0];
            const dz = z - before.position[2];
            const step = Math.hypot(dx, dz);
            minClearance = Math.min(
              minClearance,
              size.width / 2 - HERD_EDGE_MARGIN - radius - Math.abs(x),
              size.depth / 2 - HERD_EDGE_MARGIN - radius - Math.abs(z),
              index === 0 ? -2 * radius - x : x - 2 * radius,
              -Math.abs(y),
            );
            maxStep = Math.max(maxStep, step);
            activities[index].add(piggie.activity);

            if (piggie.activity === 'walk' && before.activity === 'walk') {
              maxWalkError = Math.max(maxWalkError, Math.abs(step - WALK_SPEED * frameSeconds));
              maxHeadingError = Math.max(
                maxHeadingError,
                Math.abs(dx / step - Math.cos(piggie.heading)),
                Math.abs(dz / step + Math.sin(piggie.heading)),
              );
            } else if (piggie.activity !== 'walk' && before.activity !== 'walk') {
              maxPauseStep = Math.max(maxPauseStep, step);
            }
            if (piggie.activity === 'walk' && before.activity !== 'walk') {
              const duration = seconds - pauseStarted[index];
              minPause = Math.min(minPause, duration);
              maxPause = Math.max(maxPause, duration);
              completedPauses++;
            } else if (piggie.activity !== 'walk' && before.activity === 'walk') {
              pauseStarted[index] = seconds;
            }
          }
          previous = current;
        }

        const evidence = `width=${width}, seed=${seed}`;
        expect(minClearance, evidence).toBeGreaterThanOrEqual(-1e-10);
        expect(maxStep, evidence).toBeLessThanOrEqual(WALK_SPEED * frameSeconds + 1e-10);
        expect(maxWalkError, evidence).toBeLessThan(1e-10);
        expect(maxHeadingError, evidence).toBeLessThan(1e-9);
        expect(maxPauseStep, evidence).toBe(0);
        expect(minPause, evidence).toBeGreaterThanOrEqual(3 - frameSeconds - 1e-10);
        expect(maxPause, evidence).toBeLessThanOrEqual(8 + frameSeconds + 1e-10);
        expect(completedPauses, evidence).toBeGreaterThan(10);
        expect(matchingActivities / (600 * 60), evidence).toBeLessThan(0.75);
        for (const choices of activities) {
          expect(choices, evidence).toEqual(new Set(['walk', 'munch', 'nap', 'idle']));
        }
      }
    },
    30000,
  );
});
