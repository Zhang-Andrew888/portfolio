import type { CageFloorSize } from './contracts';

/** The Cage Floor view is this many world units tall: one unit is a quarter of the CSS height. */
export const FLOOR_VIEW_HEIGHT = 4;

const FLOOR_DEPTH = 2.5;
/** Leaves a 5% margin on each side of the walkable rectangle. */
const FLOOR_WIDTH_SCALE = 0.9;

/**
 * The walkable Cage Floor in world units for a CSS box.
 * `depth` is always 2.5. `width` is the CSS aspect ratio × 4 × 0.9.
 */
export function floorSize(cssWidth: number, cssHeight: number): CageFloorSize {
  const aspect = cssHeight > 0 ? cssWidth / cssHeight : 0;
  return {
    width: aspect * FLOOR_VIEW_HEIGHT * FLOOR_WIDTH_SCALE,
    depth: FLOOR_DEPTH,
  };
}
