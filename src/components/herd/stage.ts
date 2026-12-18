/** The scene's camera: it looks down -z at the origin, so one world unit is the same on screen at z = 0. */
export const CAMERA = { z: 5, fov: 45 } as const;

/** How wide the two Piggies are together at scale 1, and how tall a Piggie stands below its centre. */
const HERD_WIDTH = 5.2;
const HERD_FEET = 0.8;
const MAX_SCALE = 0.45;
const SIDE_MARGIN = 0.9;
const BOTTOM_MARGIN = 0.25;

export interface Viewport {
  width: number;
  height: number;
}

/** World units per screen pixel at z = 0 for a canvas of this height. */
export function unitsPerPixel(heightPx: number): number {
  return (2 * CAMERA.z * Math.tan((CAMERA.fov * Math.PI) / 360)) / heightPx;
}

export interface HerdStage {
  scale: number;
  y: number;
  /** The x of each Piggie's centre, left to right. */
  xs: [number, number];
}

/**
 * The fixed spot for the two Piggies: side by side, centred, standing at the bottom of the first
 * screen (near The Hutch). They shrink to fit narrow screens so they never run past the edge.
 */
export function herdStage(viewportPx: Viewport): HerdStage {
  const unit = unitsPerPixel(viewportPx.height);
  const width = viewportPx.width * unit;
  const height = viewportPx.height * unit;
  const scale = Math.min(MAX_SCALE, (width * SIDE_MARGIN) / HERD_WIDTH);
  return {
    scale,
    y: -height / 2 + HERD_FEET * scale + BOTTOM_MARGIN,
    xs: [(-HERD_WIDTH / 4) * scale, (HERD_WIDTH / 4) * scale],
  };
}

/** The camera's height for a page scrolled by `scrollPx`: the stage stays fixed to the page, not the screen. */
export function cameraY(scrollPx: number, viewportPx: Viewport): number {
  return -Math.max(0, scrollPx) * unitsPerPixel(viewportPx.height);
}
