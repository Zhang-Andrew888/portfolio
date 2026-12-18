import { herdStage, unitsPerPixel, cameraY, type Rect, type Viewport } from './stage';
import { settleSpot, type PiggieTarget, type TrajectoryPoint } from './settleSpot';
import { planSafeTrajectory } from './trajectory';

/** A Piggie that is not on screen: it has no spot and nothing to draw. */
export const HIDDEN: PiggieTarget = { x: 0, y: 0, scale: 0, visible: false };

/** Moves smaller than this many page pixels are layout noise, not a reason to run. */
const SAME_SPOT_PIXELS = 2;
const SAME_SCALE = 0.005;

export function viewportTarget(spot: ReturnType<typeof settleSpot>, viewport: Viewport, scrollY: number): PiggieTarget {
  const unit = unitsPerPixel(viewport.height);
  const centerX = (spot.left + spot.right) / 2;
  const centerY = (spot.top + spot.bottom) / 2;
  return {
    x: (centerX - viewport.width / 2) * unit,
    y: cameraY(scrollY, viewport) + (viewport.height / 2 - centerY) * unit,
    scale: spot.scale,
    visible: spot.visible,
  };
}

export function pagePoint(target: TrajectoryPoint, viewport: Viewport): TrajectoryPoint {
  const unit = unitsPerPixel(viewport.height);
  return {
    x: viewport.width / 2 + target.x / unit,
    y: viewport.height / 2 - target.y / unit,
    scale: target.scale,
  };
}

export function trajectoryInWorld(route: readonly TrajectoryPoint[] | null, viewport: Viewport): TrajectoryPoint[] | undefined {
  if (!route) return undefined;
  const unit = unitsPerPixel(viewport.height);
  return route.map((point) => ({
    x: (point.x - viewport.width / 2) * unit,
    y: (viewport.height / 2 - point.y) * unit,
    scale: point.scale,
  }));
}

/** Where one Piggie stands in The Hutch's Herd area (page pixels in, world position out). */
export function hutchTarget(index: 0 | 1, area: Rect, column: Rect, viewport: Viewport): PiggieTarget {
  const stage = herdStage(area, viewport);
  return {
    x: stage.xs[index],
    y: stage.y,
    scale: stage.scale,
    visible: stage.scale > 0,
    column,
    placeId: 'hutch',
  };
}

/**
 * Where a Piggie settles at a Place, from the Section's and its content's boxes in page pixels.
 * A Section on screen is measured as the Visitor sees it; one that has scrolled away is measured as
 * if its top were at the top of the screen, so its spot stays beside its own heading.
 */
export function placeTarget(
  placeId: string,
  section: Rect,
  content: Rect,
  viewport: Viewport,
  scrollY: number,
): PiggieTarget {
  const onScreen = section.bottom > scrollY && section.top < scrollY + viewport.height;
  const scroll = onScreen ? scrollY : section.top;
  const toScreen = (rect: Rect): Rect => ({
    left: rect.left,
    right: rect.right,
    top: rect.top - scroll,
    bottom: rect.bottom - scroll,
  });
  const spot = settleSpot(toScreen(section), viewport, toScreen(content));
  return spot.visible
    ? { ...viewportTarget(spot, viewport, scroll), column: content, placeId }
    : { ...HIDDEN, placeId };
}

function sameSpot(a: PiggieTarget, b: PiggieTarget, viewport: Viewport): boolean {
  if (a.visible !== b.visible) return false;
  if (!a.visible) return true;
  const from = pagePoint(a, viewport);
  const to = pagePoint(b, viewport);
  return (
    Math.abs(from.x - to.x) <= SAME_SPOT_PIXELS &&
    Math.abs(from.y - to.y) <= SAME_SPOT_PIXELS &&
    Math.abs(a.scale - b.scale) <= SAME_SCALE
  );
}

export interface RetargetContext {
  viewport: Viewport;
  scrollY: number;
  /** The Hutch's Herd area and content, in page pixels, or null while the page has none. */
  hutch: { area: Rect; content: Rect } | null;
  /** Each Place's Section and content, in page pixels, by Place id. */
  places: Readonly<Record<string, { section: Rect; content: Rect }>>;
  /** The content of every Place, in page pixels. */
  columns: readonly Rect[];
  /** Where each Piggie is drawn right now, in world units. */
  poses: readonly [TrajectoryPoint | null, TrajectoryPoint | null];
}

/** Plan a move from the Piggie's sampled pose; a route that cannot keep clear of content hides it. */
function moveFrom(
  origin: PiggieTarget,
  target: PiggieTarget,
  sourceColumn: Rect,
  context: RetargetContext,
): PiggieTarget {
  if (!target.visible) return target;
  if (!origin.visible) return target;
  const route = planSafeTrajectory(
    pagePoint(origin, context.viewport),
    pagePoint(target, context.viewport),
    context.viewport,
    sourceColumn,
    target.column ?? sourceColumn,
    context.columns,
  );
  return route
    ? { ...target, trajectory: trajectoryInWorld(route, context.viewport) }
    : { ...HIDDEN, placeId: target.placeId };
}

/**
 * Re-plan the Herd after the page's size or layout changed. A Piggie nothing has placed yet goes to
 * The Hutch. A Piggie settled at a Place keeps that Place and is moved only if its spot really
 * moved, along a route planned from where it is now. One in The Hutch's Herd area glides within
 * that area, which holds no content; from anywhere else it is routed like any other move.
 */
export function retargetOnResize(
  current: readonly [PiggieTarget, PiggieTarget],
  context: RetargetContext,
): [PiggieTarget, PiggieTarget] {
  const next = current.map((piggie, index): PiggieTarget => {
    const slot = index as 0 | 1;
    const pose = context.poses[slot];
    const origin: PiggieTarget = pose ? { ...piggie, ...pose } : piggie;

    if (piggie.placeId === undefined) {
      return context.hutch
        ? hutchTarget(slot, context.hutch.area, context.hutch.content, context.viewport)
        : piggie;
    }

    if (piggie.placeId === 'hutch') {
      if (!context.hutch) return piggie;
      const target = hutchTarget(slot, context.hutch.area, context.hutch.content, context.viewport);
      if (sameSpot(piggie, target, context.viewport)) return piggie;
      const at = pagePoint(origin, context.viewport);
      const { area } = context.hutch;
      const inArea = at.x >= area.left && at.x <= area.right && at.y >= area.top && at.y <= area.bottom;
      return origin.visible && !inArea
        ? moveFrom(origin, target, context.hutch.content, context)
        : target;
    }

    const place = context.places[piggie.placeId];
    if (!place) return piggie;
    const target = placeTarget(piggie.placeId, place.section, place.content, context.viewport, context.scrollY);
    if (sameSpot(piggie, target, context.viewport)) return piggie;
    return moveFrom(origin, target, place.content, context);
  });
  return next.every((piggie, index) => piggie === current[index])
    ? (current as [PiggieTarget, PiggieTarget])
    : [next[0], next[1]];
}
