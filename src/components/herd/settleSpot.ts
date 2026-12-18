import { CAMERA, unitsPerPixel, type Rect, type Viewport } from './stage';

/** A conservative sphere enclosing the body, head, feet and ears, in model units. */
export const PIGGIE_BOUND_RADIUS = 1.8;

export function projectedPiggieBounds(
  center: { x: number; y: number },
  scale: number,
  viewport: Viewport,
  rotationY = 0,
): Rect {
  void rotationY;
  const radiusWorld = PIGGIE_BOUND_RADIUS * Math.max(0, scale);
  const perspective = CAMERA.z / Math.max(0.1, CAMERA.z - radiusWorld);
  const radiusPixels = radiusWorld / unitsPerPixel(viewport.height) * perspective;
  return {
    left: center.x - radiusPixels,
    right: center.x + radiusPixels,
    top: center.y - radiusPixels,
    bottom: center.y + radiusPixels,
  };
}

export function scaleForDiameter(diameter: number, viewport: Viewport, cap = 0.5): number {
  let low = 0;
  let high = cap;
  for (let step = 0; step < 32; step += 1) {
    const middle = (low + high) / 2;
    const bounds = projectedPiggieBounds({ x: 0, y: 0 }, middle, viewport);
    if (bounds.right - bounds.left <= diameter) low = middle;
    else high = middle;
  }
  return low;
}

export interface Spot extends Rect {
  scale: number;
  visible: boolean;
}

export interface PiggieTarget {
  x: number;
  y: number;
  scale: number;
  visible: boolean;
  column?: Rect;
  trajectory?: TrajectoryPoint[];
  /** Jump straight to this spot: no safe route exists, so there must be no in-flight path to draw. */
  snap?: boolean;
  placeId?: string;
}

export interface TrajectoryPoint {
  x: number;
  y: number;
  scale: number;
}

/** Replace one Piggie's destination while preserving the other Piggie's settled position. */
export function assignPiggieTarget(
  current: readonly [PiggieTarget, PiggieTarget],
  index: 0 | 1,
  target: PiggieTarget,
): [PiggieTarget, PiggieTarget] {
  const next: [PiggieTarget, PiggieTarget] = [...current];
  next[index] = target;
  return next;
}

/** The smallest a Piggie may be drawn, as the width of its bounds in pixels; smaller reads as a speck. */
export const MIN_PIGGIE_DIAMETER = { phone: 24, desktop: 120 } as const;
const PHONE_BREAKPOINT = 768;

/**
 * The reserved content column of a Section, in page pixels: its content box (the Section less its
 * padding, which is where a Place leaves the Herd its room), widened to take in anything that
 * spills past it. The Piggie settles outside this column, never over it.
 */
export function reservedColumn(
  section: Rect,
  padding: { left: number; right: number },
  children: readonly Rect[],
): Rect {
  const column: Rect = {
    left: section.left + padding.left,
    right: section.right - padding.right,
    top: section.top,
    bottom: section.bottom,
  };
  for (const child of children) {
    column.left = Math.min(column.left, child.left);
    column.right = Math.max(column.right, child.right);
    column.top = Math.min(column.top, child.top);
    column.bottom = Math.max(column.bottom, child.bottom);
  }
  return column;
}

/**
 * Find a viewport position wholly outside the reserved content column, preferring the wider side
 * margin. If the margin cannot hold a Piggie of a usable size, it stays out of view.
 */
export function settleSpot(
  section: Rect,
  viewport: Viewport,
  content: Rect,
  piggieSize = viewport.width < PHONE_BREAKPOINT ? 28 : 180,
): Spot {
  const gap = 12;
  const leftWidth = Math.max(0, content.left);
  const rightWidth = Math.max(0, viewport.width - content.right);
  const side = rightWidth >= leftWidth ? 'right' : 'left';
  const available = Math.max(leftWidth, rightWidth);
  const minimum = viewport.width < PHONE_BREAKPOINT ? MIN_PIGGIE_DIAMETER.phone : MIN_PIGGIE_DIAMETER.desktop;
  if (available - gap < minimum) {
    return { left: 0, right: 0, top: 0, bottom: 0, scale: 0, visible: false };
  }
  const scale = scaleForDiameter(Math.min(piggieSize, available - gap), viewport);
  const centerX = side === 'right' ? content.right + gap + Math.min(piggieSize, available - gap) / 2 : content.left - gap - Math.min(piggieSize, available - gap) / 2;
  const preferredY = Math.max(0, section.top + 112);
  const provisional = projectedPiggieBounds({ x: centerX, y: preferredY }, scale, viewport);
  const centerY = Math.max(provisional.bottom - preferredY, Math.min(viewport.height - (provisional.bottom - preferredY), preferredY));
  const bounds = projectedPiggieBounds({ x: centerX, y: centerY }, scale, viewport);
  return {
    ...bounds,
    scale,
    visible: true,
  };
}

/** The Place order determines which Piggie runs to each new Place. */
export function piggieForPlace(index: number): 0 | 1 {
  return (index % 2) as 0 | 1;
}
