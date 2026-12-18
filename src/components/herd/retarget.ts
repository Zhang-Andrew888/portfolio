import { herdStage, unitsPerPixel, cameraY, type Rect, type Viewport } from './stage';
import { PLACES } from '../../data/places';
import { piggieForPlace, settleSpot, type PiggieTarget, type TrajectoryPoint } from './settleSpot';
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

/**
 * Plan a move from the Piggie's sampled pose. When no route keeps clear of content (or the Piggie's
 * own column is unknown) it jumps to the target instead of crossing the page in a straight line.
 */
function moveFrom(
  origin: PiggieTarget,
  target: PiggieTarget,
  sourceColumn: Rect | undefined,
  context: RetargetContext,
): PiggieTarget {
  if (!target.visible || !origin.visible) return target;
  const route = sourceColumn
    ? planSafeTrajectory(
        pagePoint(origin, context.viewport),
        pagePoint(target, context.viewport),
        context.viewport,
        sourceColumn,
        target.column ?? sourceColumn,
        context.columns,
      )
    : null;
  return route
    ? { ...target, trajectory: trajectoryInWorld(route, context.viewport) }
    : { ...target, snap: true };
}

/** The Piggie as drawn right now: its target, with the pose it has actually reached. */
function currentOrigin(piggie: PiggieTarget, pose: TrajectoryPoint | null): PiggieTarget {
  return pose ? { ...piggie, ...pose } : piggie;
}

/** The content its Piggie is leaving, measured now when the page still has it. */
function sourceColumnOf(origin: PiggieTarget, context: RetargetContext): Rect | undefined {
  return (origin.placeId ? context.places[origin.placeId]?.content : undefined) ?? origin.column;
}

/**
 * A Place has come into view. Arriving at The Hutch brings every Piggie that is away home, each to
 * its own spot; arriving at any other Place sends the one Piggie assigned to it. Every move is
 * planned from the Piggie's sampled pose.
 */
export function retargetOnPlaceInView(
  current: readonly [PiggieTarget, PiggieTarget],
  placeId: string,
  context: RetargetContext,
): [PiggieTarget, PiggieTarget] {
  const next = current.map((piggie, index): PiggieTarget => {
    const slot = index as 0 | 1;
    const origin = currentOrigin(piggie, context.poses[slot]);

    if (placeId === 'hutch') {
      if (!context.hutch || (piggie.placeId === 'hutch' && piggie.visible)) return piggie;
      const target = hutchTarget(slot, context.hutch.area, context.hutch.content, context.viewport);
      return moveFrom(origin, target, sourceColumnOf(origin, context), context);
    }

    const place = context.places[placeId];
    const placeIndex = PLACES.findIndex(({ id }) => id === placeId);
    if (!place || placeIndex < 0 || piggieForPlace(placeIndex) !== slot) return piggie;
    const target = placeTarget(placeId, place.section, place.content, context.viewport, context.scrollY);
    if (piggie.placeId === placeId && (piggie.visible || !target.visible)) return piggie;
    return moveFrom(origin, target, sourceColumnOf(origin, context), context);
  });
  return next.every((piggie, index) => piggie === current[index])
    ? (current as [PiggieTarget, PiggieTarget])
    : [next[0], next[1]];
}

/** The IntersectionObserver steps at which a Place's visibility is re-evaluated. */
export const IN_VIEW_THRESHOLDS = Array.from({ length: 21 }, (_, step) => step / 20);

/**
 * Which Place the Visitor is at: of the Sections showing at least a quarter of themselves or of the
 * screen, whichever is less, the one showing the largest share of what it can show. A Section
 * several screens tall still counts, and a short one at the foot of the page still wins. Ties go to
 * the later Section. Boxes are in viewport pixels.
 */
export function placeInView(
  sections: readonly { id: string; top: number; bottom: number }[],
  viewportHeight: number,
): string | null {
  let best: { id: string; share: number } | null = null;
  for (const { id, top, bottom } of sections) {
    const height = bottom - top;
    if (height <= 0) continue;
    const visible = Math.min(bottom, viewportHeight) - Math.max(top, 0);
    const showable = Math.min(height, viewportHeight);
    if (visible < showable * 0.25) continue;
    const share = visible / showable;
    if (!best || share >= best.share) best = { id, share };
  }
  return best?.id ?? null;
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
    const origin = currentOrigin(piggie, pose);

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
