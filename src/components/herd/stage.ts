/** The scene's camera: it looks down -z at the origin, so one world unit is the same on screen at z = 0. */
export const CAMERA = { z: 5, fov: 45 } as const;

/** How wide the two Piggies are together at scale 1, and how far they reach above and below their centre. */
const HERD_WIDTH = 5.2;
const HERD_REACH_UP = 0.7;
const HERD_REACH_DOWN = 0.8;
const MAX_SCALE = 0.5;
/** Piggies that turn toward the camera look larger than they are, so keep clear of the area's edges. */
const FIT = 0.8;

export interface Viewport {
  width: number;
  height: number;
}

/** A box in page pixels: x from the page's left edge and y from the top of the page. */
export interface Rect {
  left: number;
  right: number;
  top: number;
  bottom: number;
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
 * The fixed spot for the two Piggies: side by side, centred in `area` (the content-free box The
 * Hutch reserves for the Herd, in page pixels) and standing on its bottom edge. They shrink to
 * fit a small area so they never reach past it.
 */
export function herdStage(area: Rect, viewport: Viewport): HerdStage {
  const unit = unitsPerPixel(viewport.height);
  const width = (area.right - area.left) * unit;
  const height = (area.bottom - area.top) * unit;
  const scale = Math.max(
    0,
    Math.min(
      MAX_SCALE,
      (width * FIT) / HERD_WIDTH,
      (height * FIT) / (HERD_REACH_UP + HERD_REACH_DOWN),
    ),
  );
  const centreX = ((area.left + area.right) / 2 - viewport.width / 2) * unit;
  const standingY = (viewport.height / 2 - area.bottom) * unit;
  // Stand on the bottom edge with a margin that keeps the whole height inside the area.
  const margin = (height - scale * (HERD_REACH_UP + HERD_REACH_DOWN)) / 2;
  return {
    scale,
    y: standingY + margin + HERD_REACH_DOWN * scale,
    xs: [centreX - (HERD_WIDTH / 4) * scale, centreX + (HERD_WIDTH / 4) * scale],
  };
}

/** The page-pixel box the two Piggies reach, from a stage's world position and scale. */
export function stageBox(stage: HerdStage, viewport: Viewport): Rect {
  const unit = unitsPerPixel(viewport.height);
  const toX = (world: number) => viewport.width / 2 + world / unit;
  const toY = (world: number) => viewport.height / 2 - world / unit;
  return {
    left: toX(stage.xs[0] - (HERD_WIDTH / 4) * stage.scale),
    right: toX(stage.xs[1] + (HERD_WIDTH / 4) * stage.scale),
    top: toY(stage.y + HERD_REACH_UP * stage.scale),
    bottom: toY(stage.y - HERD_REACH_DOWN * stage.scale),
  };
}

/** A page-pixel box from an element's viewport rect and the page's scroll position. */
export function pageRect(
  rect: { left: number; right: number; top: number; bottom: number },
  scroll: { x: number; y: number },
): Rect {
  return {
    left: rect.left + scroll.x,
    right: rect.right + scroll.x,
    top: rect.top + scroll.y,
    bottom: rect.bottom + scroll.y,
  };
}

/** The camera's height for a page scrolled by `scrollPx`: the stage stays fixed to the page, not the screen. */
export function cameraY(scrollPx: number, viewport: Viewport): number {
  return -Math.max(0, scrollPx) * unitsPerPixel(viewport.height);
}
