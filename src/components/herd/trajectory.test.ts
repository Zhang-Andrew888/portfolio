import { describe, expect, it } from 'vitest';
import { projectedPiggieBounds, scaleForDiameter } from './settleSpot';
import { planSafeTrajectory, sampleTrajectory } from './trajectory';
import type { Rect, Viewport } from './stage';

const VIEWPORT: Viewport = { width: 1280, height: 800 };
const HUTCH_COLUMN: Rect = { left: 80, right: 656, top: 100, bottom: 420 };
const PROJECTS_COLUMN: Rect = { left: 48, right: 1232, top: 850, bottom: 2200 };
const COLUMNS = [HUTCH_COLUMN, PROJECTS_COLUMN];
const GUTTER_SCALE = scaleForDiameter(36, VIEWPORT);

function expectPathClear(points: NonNullable<ReturnType<typeof planSafeTrajectory>>, columns: Rect[]) {
  for (let index = 0; index <= 600; index += 1) {
    const point = sampleTrajectory(points, index / 600);
    const bounds = projectedPiggieBounds(point, point.scale, VIEWPORT);
    for (const column of columns) {
      expect(
        bounds.right <= column.left || bounds.left >= column.right || bounds.bottom <= column.top || bounds.top >= column.bottom,
        JSON.stringify({ index, point, bounds, column }),
      ).toBe(true);
    }
  }
}

describe('safe Piggie trajectories', () => {
  it('leaves The Hutch through its free side before crossing the shared edge gutter', () => {
    const path = planSafeTrajectory(
      { x: 900, y: 550, scale: 0.5 },
      { x: 1262, y: 1100, scale: GUTTER_SCALE },
      VIEWPORT,
      HUTCH_COLUMN,
      PROJECTS_COLUMN,
      COLUMNS,
    );
    expect(path).not.toBeNull();
    expect(path?.[0]).toEqual({ x: 900, y: 550, scale: 0.5 });
    expect(path?.[1]).toEqual({ x: 900, y: 550, scale: GUTTER_SCALE });
    expectPathClear(path!, COLUMNS);
  });

  it('returns from a Place through the edge gutter before growing in The Hutch', () => {
    const path = planSafeTrajectory(
      { x: 1262, y: 1100, scale: GUTTER_SCALE },
      { x: 900, y: 550, scale: 0.5 },
      VIEWPORT,
      PROJECTS_COLUMN,
      HUTCH_COLUMN,
      COLUMNS,
    );
    expect(path).not.toBeNull();
    expectPathClear(path!, COLUMNS);
  });

  it('starts a reversed run from the Piggie’s sampled position and scale, however early or late it turns back', () => {
    const home = { x: 900, y: 550, scale: 0.5 };
    const outbound = planSafeTrajectory(
      home,
      { x: 1262, y: 1100, scale: GUTTER_SCALE },
      VIEWPORT,
      HUTCH_COLUMN,
      PROJECTS_COLUMN,
      COLUMNS,
    );
    expect(outbound).not.toBeNull();

    for (const progress of [0.05, 0.2, 0.43, 0.7, 0.95]) {
      const currentPose = sampleTrajectory(outbound!, progress);
      const replacement = planSafeTrajectory(currentPose, home, VIEWPORT, PROJECTS_COLUMN, HUTCH_COLUMN, COLUMNS);

      expect(replacement, `progress ${progress}`).not.toBeNull();
      expect(replacement![0]).toEqual(currentPose);
      expect(replacement!.at(-1)).toEqual(home);
      expectPathClear(replacement!, COLUMNS);
    }
  });

  it('runs between Places whose margins are as wide as the Herd gutter, arriving at full size', () => {
    const places: Rect[] = [
      { left: 48, right: 1024, top: 800, bottom: 1500 },
      { left: 48, right: 1024, top: 1500, bottom: 2800 },
    ];
    const here = { x: 1126, y: 900, scale: scaleForDiameter(180, VIEWPORT) };
    const there = { x: 1126, y: 1700, scale: scaleForDiameter(180, VIEWPORT) };
    const path = planSafeTrajectory(here, there, VIEWPORT, places[0], places[1], places);

    expect(path).not.toBeNull();
    expect(path!.at(-1)).toEqual(there);
    expectPathClear(path!, places);
  });

  it('hides a Piggie when no shared safe gutter can fit it', () => {
    const phone: Viewport = { width: 375, height: 812 };
    expect(
      planSafeTrajectory(
        { x: 180, y: 400, scale: 0.08 },
        { x: 180, y: 900, scale: 0.08 },
        phone,
        { left: 16, right: 359, top: 300, bottom: 700 },
        { left: 16, right: 359, top: 800, bottom: 1200 },
        [
          { left: 16, right: 359, top: 300, bottom: 700 },
          { left: 16, right: 359, top: 800, bottom: 1200 },
        ],
      ),
    ).toBeNull();
  });
});
