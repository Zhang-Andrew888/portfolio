import { describe, expect, it } from 'vitest';
import { projectedPiggieBounds, scaleForDiameter } from './settleSpot';
import { planInterruptedTrajectory, planSafeTrajectory, sampleTrajectory } from './trajectory';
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
    expect(path?.[0]).toMatchObject({ x: 900, y: 550, scale: GUTTER_SCALE });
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

  it('replaces an interrupted run from the Piggie’s sampled current pose', () => {
    const outbound = planSafeTrajectory(
      { x: 900, y: 550, scale: 0.5 },
      { x: 1262, y: 1100, scale: GUTTER_SCALE },
      VIEWPORT,
      HUTCH_COLUMN,
      PROJECTS_COLUMN,
      COLUMNS,
    );
    expect(outbound).not.toBeNull();
    const currentPose = sampleTrajectory(outbound!, 0.43);
    const replacement = planInterruptedTrajectory(
      outbound!,
      0.43,
      { x: 900, y: 550, scale: 0.5 },
      VIEWPORT,
      PROJECTS_COLUMN,
      HUTCH_COLUMN,
      COLUMNS,
    );

    expect(replacement).not.toBeNull();
    expect(replacement?.[0]).toEqual(currentPose);
    expectPathClear(replacement!, COLUMNS);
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
