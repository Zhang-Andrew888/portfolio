import { describe, expect, it } from 'vitest';
import type { CageFloorSize } from '../stage/contracts';
import {
  planHerd,
  resizeFloor,
  PIGGIE_FOOTPRINT_RADIUS,
  HERD_EDGE_MARGIN,
  WALK_SPEED,
  ARRIVAL_SECONDS,
} from './behavior';
import type { HerdFrame } from './behavior';

const floor: CageFloorSize = { width: 12, depth: 2.5 };
const FRAME_SECONDS = 1 / 60;
const WALK_STEP = WALK_SPEED * FRAME_SECONDS;

function sizeAt(widthPx: number): CageFloorSize {
  return { width: widthPx / 224 * 4 * 0.9, depth: 2.5 };
}

function snapshot(seed: number, size: CageFloorSize, seconds: number): HerdFrame {
  const plan = planHerd(seed, size);
  return { floor: size, scale: plan.scale, piggies: plan.at(seconds) };
}

function distance(
  a: readonly [number, number, number],
  b: readonly [number, number, number],
): number {
  return Math.hypot(a[0] - b[0], a[2] - b[2]);
}

function expectInsideFloor(frame: HerdFrame) {
  const radius = frame.scale * PIGGIE_FOOTPRINT_RADIUS;
  expect(Number.isFinite(frame.scale)).toBe(true);
  expect(frame.scale).toBeGreaterThanOrEqual(0);
  for (const piggie of frame.piggies) {
    expect(piggie.position.every(Number.isFinite)).toBe(true);
    expect(Math.abs(piggie.position[0]) + radius).toBeLessThanOrEqual(frame.floor.width / 2 + 1e-10);
    expect(Math.abs(piggie.position[2]) + radius).toBeLessThanOrEqual(frame.floor.depth / 2 + 1e-10);
  }
}

describe('planHerd', () => {
  it('returns exactly two Piggies with positions, headings and quiet activities after arrival', () => {
    const plan = planHerd(42, floor);
    const piggies = plan.at(ARRIVAL_SECONDS);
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

  it.each([320, 375, 1280, 1920])(
    'arrives from opposite Cage Floor edges to resting spots within 2 seconds at %ipx',
    (width) => {
      const size = sizeAt(width);
      const plan = planHerd(42, size);
      const radius = plan.scale * PIGGIE_FOOTPRINT_RADIUS;
      const start = plan.at(0);
      const resting = plan.at(ARRIVAL_SECONDS);
      expect(ARRIVAL_SECONDS).toBeGreaterThan(0);
      expect(ARRIVAL_SECONDS).toBeLessThanOrEqual(2);
      expect(start[0].position[0]).toBeCloseTo(-size.width / 2 + HERD_EDGE_MARGIN + radius);
      expect(start[1].position[0]).toBeCloseTo(size.width / 2 - HERD_EDGE_MARGIN - radius);
      expect(start[0].activity).toBe('walk');
      expect(start[1].activity).toBe('walk');
      expect(start[0].position[0]).toBeLessThan(resting[0].position[0]);
      expect(start[1].position[0]).toBeGreaterThan(resting[1].position[0]);
      for (const index of [0, 1] as const) {
        expect(resting[index].activity).not.toBe('walk');
        expect(plan.at(2)[index].position).toEqual(resting[index].position);
        expect(distance(plan.at(ARRIVAL_SECONDS - 1e-8)[index].position, resting[index].position))
          .toBeLessThan(1e-6);
        let previous = start[index];
        for (let frame = 1; frame <= Math.ceil(ARRIVAL_SECONDS / FRAME_SECONDS); frame++) {
          const current = plan.at(Math.min(ARRIVAL_SECONDS, frame * FRAME_SECONDS))[index];
          expect(current.position[2]).toBeCloseTo(resting[index].position[2]);
          expect(Math.abs(current.position[0]) + radius + HERD_EDGE_MARGIN)
            .toBeLessThanOrEqual(size.width / 2 + 1e-10);
          expect(Math.abs(current.position[2]) + radius + HERD_EDGE_MARGIN)
            .toBeLessThanOrEqual(size.depth / 2 + 1e-10);
          if (index === 0) {
            expect(current.position[0]).toBeGreaterThanOrEqual(previous.position[0] - 1e-12);
          } else {
            expect(current.position[0]).toBeLessThanOrEqual(previous.position[0] + 1e-12);
          }
          expect(distance(previous.position, current.position)).toBeLessThanOrEqual(WALK_STEP + 1e-10);
          previous = current;
        }
      }
      expect(plan.at(0)[0].position[0] + radius).toBeLessThanOrEqual(-radius);
      expect(plan.at(0)[1].position[0] - radius).toBeGreaterThanOrEqual(radius);
    },
  );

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
        let previous = plan.at(ARRIVAL_SECONDS);
        const pauseStarted = [ARRIVAL_SECONDS, ARRIVAL_SECONDS];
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
          const seconds = ARRIVAL_SECONDS + frame / 60;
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

describe('resizeFloor', () => {
  it('maps a tiny resize proportionally and leaves the input snapshot unchanged', () => {
    const from = snapshot(42, floor, 30);
    const original = structuredClone(from);
    const to = { width: floor.width * 1.0001, depth: floor.depth * 1.0001 };
    const resized = resizeFloor(from, to);
    expect(from).toEqual(original);
    expect(resized.floor).toEqual(to);
    for (const index of [0, 1] as const) {
      expect(resized.piggies[index].position[0]).toBeCloseTo(
        from.piggies[index].position[0] * to.width / floor.width,
        10,
      );
      expect(resized.piggies[index].position[2]).toBeCloseTo(
        from.piggies[index].position[2] * to.depth / floor.depth,
        10,
      );
      const moved = distance(from.piggies[index].position, resized.piggies[index].position);
      if (moved > 1e-12) {
        expect(resized.piggies[index].activity).toBe('walk');
      } else {
        expect(resized.piggies[index].heading).toBe(from.piggies[index].heading);
        expect(resized.piggies[index].activity).toBe(from.piggies[index].activity);
      }
    }
    expectInsideFloor(resized);
    expect(resizeFloor(from, floor).piggies.map((piggie) => piggie.position))
      .toEqual(from.piggies.map((piggie) => piggie.position));
  });

  it('keeps a gradual resize within one frame of walking while staying inside the new box', () => {
    for (let seed = 0; seed < 8; seed++) {
      for (const direction of [-1, 1] as const) {
        const startWidth = direction === -1 ? 1920 : 320;
        let previous = snapshot(seed, sizeAt(startWidth), 30);
        for (let frame = 1; frame <= 16000; frame++) {
          const to = sizeAt(startWidth + direction * frame / 10);
          const current = resizeFloor(previous, to);
          expectInsideFloor({ ...current, floor: to });
          for (const index of [0, 1] as const) {
            expect(distance(previous.piggies[index].position, current.piggies[index].position))
              .toBeLessThanOrEqual(WALK_STEP + 1e-10);
          }
          previous = current;
        }
      }
    }
  }, 30000);

  it('keeps both Piggies inside after an abrupt shrink, even when that jump exceeds one walking step', () => {
    let requiredJump = false;
    for (let seed = 0; seed < 20; seed++) {
      for (const seconds of [0, 0.75, 30, 90]) {
        const from = snapshot(seed, sizeAt(1920), seconds);
        const to = sizeAt(320);
        const current = resizeFloor(from, to);
        expectInsideFloor({ ...current, floor: to });
        for (const index of [0, 1] as const) {
          const jump = distance(from.piggies[index].position, current.piggies[index].position);
          if (jump > WALK_STEP + 1e-10) requiredJump = true;
        }
      }
    }
    expect(requiredJump).toBe(true);
  });

  it('limits growth and a shrink that still fits to one frame of walking', () => {
    const from = snapshot(42, sizeAt(1280), 30);
    for (const to of [sizeAt(1920), { width: from.floor.width * 0.99999, depth: from.floor.depth }]) {
      const current = resizeFloor(from, to);
      expectInsideFloor({ ...current, floor: to });
      for (const index of [0, 1] as const) {
        expect(distance(from.piggies[index].position, current.piggies[index].position))
          .toBeLessThanOrEqual(WALK_STEP + 1e-10);
      }
    }
  });

  it('budgets walking and a resize together against the previous displayed frame', () => {
    const size = sizeAt(1280);
    const plan = planHerd(0, size);
    const previous: HerdFrame = { floor: size, scale: plan.scale, piggies: plan.at(21.05) };
    const to = sizeAt(1281);
    const walked = planHerd(0, to).at(21.05 + FRAME_SECONDS);
    expect(plan.at(21.05 + FRAME_SECONDS)[1].activity).toBe('walk');
    const current = resizeFloor(previous, to, walked);
    expectInsideFloor({ ...current, floor: to });
    for (const index of [0, 1] as const) {
      const mapped = [
        previous.piggies[index].position[0] * to.width / size.width,
        0,
        previous.piggies[index].position[2] * to.depth / size.depth,
      ] as const;
      expect(distance(previous.piggies[index].position, current.piggies[index].position))
        .toBeLessThanOrEqual(WALK_STEP + 1e-10);
      expect(distance(current.piggies[index].position, mapped)).toBeLessThanOrEqual(
        distance(previous.piggies[index].position, mapped) + 1e-10,
      );
    }
  });

  it('restores Piggie scale after the Cage Floor shrinks and grows again', () => {
    const start = snapshot(0, sizeAt(320), 30);
    const collapsed = resizeFloor(start, { width: 0, depth: 0 });
    expect(collapsed.scale).toBe(0);
    let restored = resizeFloor(collapsed, sizeAt(320));
    for (let frame = 0; frame < 20000; frame++) restored = resizeFloor(restored, sizeAt(320));
    expect(restored.scale).toBeCloseTo(start.scale);
    expectInsideFloor(restored);

    let expanded = resizeFloor(start, sizeAt(1920));
    for (let frame = 0; frame < 20000; frame++) expanded = resizeFloor(expanded, sizeAt(1920));
    expect(expanded.scale).toBeCloseTo(planHerd(0, sizeAt(1920)).scale);
    expectInsideFloor(expanded);
  });

  it('keeps Piggie growth within one walking frame when the Cage Floor expands', () => {
    const start = snapshot(0, sizeAt(320), 30);
    const expanded = resizeFloor(start, sizeAt(1920));
    expectInsideFloor(expanded);
    for (const index of [0, 1] as const) {
      expect(distance(start.piggies[index].position, expanded.piggies[index].position))
        .toBeLessThanOrEqual(WALK_STEP + 1e-10);
    }
  });

  it('preserves an unfinished remap when the Cage Floor changes again', () => {
    const start = snapshot(0, sizeAt(320), 30);
    const wide = sizeAt(1920);
    const next = sizeAt(1919.9);
    let current = resizeFloor(start, wide);
    current = resizeFloor(current, next);
    for (let frame = 0; frame < 20000; frame++) current = resizeFloor(current, next);
    expectInsideFloor({ ...current, floor: next });
    expect(current.piggies[0].position[0]).toBeCloseTo(
      start.piggies[0].position[0] * next.width / start.floor.width,
      5,
    );
  });

  it('keeps the proportional remap across sequential resizes with planned poses', () => {
    const startSize = sizeAt(320);
    const startPlan = planHerd(0, startSize);
    let current: HerdFrame = {
      floor: startSize,
      scale: startPlan.scale,
      piggies: startPlan.at(ARRIVAL_SECONDS),
    };
    const startX = current.piggies[0].position[0];
    for (let frame = 1; frame <= 16000; frame++) {
      const to = sizeAt(320 + (1920 - 320) * frame / 16000);
      current = resizeFloor(current, to, planHerd(0, to).at(ARRIVAL_SECONDS));
      expectInsideFloor({ ...current, floor: to });
    }
    const wide = sizeAt(1920);
    for (let frame = 0; frame < 20000; frame++) {
      current = resizeFloor(current, wide, planHerd(0, wide).at(ARRIVAL_SECONDS));
    }
    expectInsideFloor({ ...current, floor: wide });
    expect(current.piggies[0].position[0]).toBeCloseTo(startX * wide.width / startSize.width, 3);
    expect(current.piggies[0].position[0]).toBeGreaterThan(-12);
  });

  it('matches activity and heading to remapped movement through a pause and walk', () => {
    const start = snapshot(0, sizeAt(320), 30);
    const wide = sizeAt(1920);
    const plan = planHerd(0, wide);
    let previous = resizeFloor(start, wide, plan.at(30));
    let sawPauseSlide = false;
    let sawWalk = false;
    for (let frame = 1; frame <= Math.round(8 * 60); frame++) {
      const seconds = 30 + frame / 60;
      const current = resizeFloor(previous, wide, plan.at(seconds));
      for (const index of [0, 1] as const) {
        const dx = current.piggies[index].position[0] - previous.piggies[index].position[0];
        const dz = current.piggies[index].position[2] - previous.piggies[index].position[2];
        const moved = Math.hypot(dx, dz);
        if (moved > 1e-12) {
          expect(current.piggies[index].activity).toBe('walk');
          expect(dx / moved).toBeCloseTo(Math.cos(current.piggies[index].heading), 6);
          expect(dz / moved).toBeCloseTo(-Math.sin(current.piggies[index].heading), 6);
          if (plan.at(seconds)[index].activity !== 'walk') sawPauseSlide = true;
          else sawWalk = true;
        } else {
          expect(current.piggies[index].activity).not.toBe('walk');
        }
      }
      previous = current;
    }
    expect(sawPauseSlide).toBe(true);
    expect(sawWalk).toBe(true);
    const atPause = (() => {
      let frame = resizeFloor(start, wide, plan.at(30));
      for (let step = 1; step <= Math.round((35.75 - 30) * 60); step++) {
        frame = resizeFloor(frame, wide, plan.at(30 + step / 60));
      }
      return frame;
    })();
    expect(plan.at(35.75)[0].activity).toBe('idle');
    expect(atPause.piggies[0].activity).toBe('walk');
  });

  it('keeps the remap when resizing while walking with a plan for the new floor', () => {
    const start = snapshot(0, sizeAt(320), 30);
    const wide = sizeAt(1920);
    const plan = planHerd(0, wide);
    let current = resizeFloor(start, wide, plan.at(30));
    expect(current.piggies[0].position[0]).toBeGreaterThan(-3);
    for (let frame = 1; frame <= 20000; frame++) {
      current = resizeFloor(current, wide, plan.at(30 + frame / 60));
    }
    const walked = plan.at(30 + 20000 / 60);
    const mappedStart = start.piggies[0].position[0] * wide.width / start.floor.width;
    expectInsideFloor({ ...current, floor: wide });
    expect(current.piggies[0].position[0]).toBeCloseTo(
      mappedStart + (walked[0].position[0] - plan.at(30)[0].position[0]),
      4,
    );
    expect(current.piggies[0].position[0]).toBeLessThan(-8);
  });

  it('budgets scale growth after the Cage Floor collapses and expands again', () => {
    const start = snapshot(0, sizeAt(320), 30);
    let current = resizeFloor(start, { width: 0, depth: 0 });
    const tiny = resizeFloor(current, { width: 0.02, depth: 0.02 });
    expectInsideFloor(tiny);
    for (const index of [0, 1] as const) {
      expect(distance(current.piggies[index].position, tiny.piggies[index].position))
        .toBeLessThanOrEqual(WALK_STEP + 1e-10);
    }
    for (let frame = 1; frame <= 400; frame++) {
      const to = {
        width: 0.02 + (start.floor.width - 0.02) * frame / 400,
        depth: 0.02 + (start.floor.depth - 0.02) * frame / 400,
      };
      const next = resizeFloor(current, to);
      expectInsideFloor({ ...next, floor: to });
      for (const index of [0, 1] as const) {
        expect(distance(current.piggies[index].position, next.piggies[index].position))
          .toBeLessThanOrEqual(WALK_STEP + 1e-10);
      }
      current = next;
    }
  });

  it('preserves an unfinished remap when planned walking continues', () => {
    const start = snapshot(0, sizeAt(320), 30);
    const wide = sizeAt(1920);
    const plan = planHerd(0, wide);
    let current = resizeFloor(start, wide);
    current = resizeFloor(current, wide, plan.at(30));
    for (let frame = 1; frame <= 20000; frame++) {
      current = resizeFloor(current, wide, plan.at(30 + frame / 60));
    }
    const walked = plan.at(30 + 20000 / 60);
    const mappedStart = start.piggies[0].position[0] * wide.width / start.floor.width;
    expectInsideFloor({ ...current, floor: wide });
    expect(current.piggies[0].position[0]).toBeCloseTo(
      mappedStart + (walked[0].position[0] - plan.at(30)[0].position[0]),
      4,
    );
  });

  it.each([30, 60, 120])(
    'uses the elapsed frame time as the resize walking budget at %i Hz',
    (hz) => {
      const frameSeconds = 1 / hz;
      const step = WALK_SPEED * frameSeconds;
      const from = snapshot(42, sizeAt(1280), 30);
      const current = resizeFloor(from, sizeAt(1920), undefined, frameSeconds);
      expectInsideFloor(current);
      for (const index of [0, 1] as const) {
        const jump = distance(from.piggies[index].position, current.piggies[index].position);
        expect(jump).toBeCloseTo(step, 10);
      }
    },
  );

  it('keeps moving toward the mapped positions after a large resize ends', () => {
    const from = snapshot(0, sizeAt(320), 30);
    const to = sizeAt(1920);
    const radius = planHerd(0, to).scale * PIGGIE_FOOTPRINT_RADIUS;
    const mapped = from.piggies.map((piggie, index) => {
      const rawX = piggie.position[0] * to.width / from.floor.width;
      const rawZ = piggie.position[2] * to.depth / from.floor.depth;
      const minX = index === 0 ? -(to.width / 2 - radius) : radius;
      const maxX = index === 0 ? -radius : to.width / 2 - radius;
      const minZ = -(to.depth / 2 - radius);
      const maxZ = to.depth / 2 - radius;
      return [
        Math.max(minX, Math.min(maxX, rawX)),
        0,
        Math.max(minZ, Math.min(maxZ, rawZ)),
      ] as const;
    });
    let current = resizeFloor(from, to);
    expect(distance(current.piggies[0].position, mapped[0])).toBeGreaterThan(WALK_STEP);
    for (let frame = 0; frame < 20000; frame++) {
      const next = resizeFloor(current, to);
      expectInsideFloor({ ...next, floor: to });
      for (const index of [0, 1] as const) {
        expect(distance(current.piggies[index].position, next.piggies[index].position))
          .toBeLessThanOrEqual(WALK_STEP + 1e-10);
      }
      current = next;
    }
    for (const index of [0, 1] as const) {
      expect(current.piggies[index].position[0]).toBeCloseTo(mapped[index][0], 6);
      expect(current.piggies[index].position[2]).toBeCloseTo(mapped[index][2], 6);
    }
  });

  it('does not throw when the Cage Floor shrinks abruptly or collapses', () => {
    const from = snapshot(42, floor, 30);
    for (const to of [
      sizeAt(320),
      { width: 4, depth: 0.5 },
      { width: 0, depth: 0 },
      { width: 0.1, depth: 0.1 },
      { width: NaN, depth: Infinity },
      { width: -1, depth: -1 },
    ]) {
      expect(() => resizeFloor(from, to)).not.toThrow();
      const current = resizeFloor(from, to);
      expect(current.piggies[0].position.every(Number.isFinite)).toBe(true);
      expect(current.piggies[1].position.every(Number.isFinite)).toBe(true);
      if (Number.isFinite(to.width) && Number.isFinite(to.depth) && to.width >= 0 && to.depth >= 0) {
        expectInsideFloor({ ...current, floor: to });
      }
    }
  });
});
