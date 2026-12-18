import type { Rect, Viewport } from './stage';
import { projectedPiggieBounds, scaleForDiameter, type TrajectoryPoint } from './settleSpot';

const MARGIN_GAP = 12;

function intersects(a: Rect, b: Rect): boolean {
  return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
}

/** Route between safe Places by shrinking in the source margin and crossing the shared edge gutter. */
export function planSafeTrajectory(
  source: TrajectoryPoint,
  destination: TrajectoryPoint,
  viewport: Viewport,
  sourceColumn: Rect,
  destinationColumn: Rect,
  allColumns: readonly Rect[],
): TrajectoryPoint[] | null {
  if (
    intersects(projectedPiggieBounds(source, source.scale, viewport), sourceColumn) ||
    intersects(projectedPiggieBounds(destination, destination.scale, viewport), destinationColumn)
  ) return null;

  const leftGutter = Math.min(...allColumns.map(({ left }) => left));
  const rightGutter = Math.min(...allColumns.map(({ right }) => viewport.width - right));
  const useRight = rightGutter >= leftGutter;
  const gutter = Math.max(leftGutter, rightGutter);
  if (gutter < MARGIN_GAP + 24) return null;

  const safeScale = scaleForDiameter(gutter - MARGIN_GAP, viewport);
  const safeRadius = (projectedPiggieBounds({ x: 0, y: 0 }, safeScale, viewport).right);
  const corridorX = useRight ? viewport.width - safeRadius : safeRadius;
  const sourceRadius = projectedPiggieBounds({ x: 0, y: 0 }, safeScale, viewport).right;
  const destinationRadius = projectedPiggieBounds({ x: 0, y: 0 }, destination.scale, viewport).right;
  const sourceGateX = useRight
    ? Math.min(corridorX, Math.max(source.x, sourceColumn.right + sourceRadius + MARGIN_GAP))
    : Math.max(corridorX, Math.min(source.x, sourceColumn.left - sourceRadius - MARGIN_GAP));
  const destinationGateX = useRight
    ? Math.min(corridorX, Math.max(destination.x, destinationColumn.right + destinationRadius + MARGIN_GAP))
    : Math.max(corridorX, Math.min(destination.x, destinationColumn.left - destinationRadius - MARGIN_GAP));

  const points: TrajectoryPoint[] = [
    { ...source, scale: safeScale },
    { x: sourceGateX, y: source.y, scale: safeScale },
    { x: corridorX, y: source.y, scale: safeScale },
    { x: corridorX, y: destination.y, scale: safeScale },
    { x: destinationGateX, y: destination.y, scale: safeScale },
    { x: destinationGateX, y: destination.y, scale: destination.scale },
    destination,
  ];
  const route = points.filter((point, index) => index === 0 || !samePoint(point, points[index - 1]));
  for (let index = 0; index <= 256; index += 1) {
    const point = sampleTrajectory(route, index / 256);
    const bounds = projectedPiggieBounds(point, point.scale, viewport);
    const collided = allColumns.find((column) => intersects(bounds, column));
    if (collided) return null;
  }
  return route;
}

/** Replace an active run from its sampled pose, so changing Places never teleports a Piggie. */
export function planInterruptedTrajectory(
  currentRoute: readonly TrajectoryPoint[],
  progress: number,
  destination: TrajectoryPoint,
  viewport: Viewport,
  sourceColumn: Rect,
  destinationColumn: Rect,
  allColumns: readonly Rect[],
): TrajectoryPoint[] | null {
  const currentPose = sampleTrajectory(currentRoute, progress);
  return planSafeTrajectory(currentPose, destination, viewport, sourceColumn, destinationColumn, allColumns);
}

function samePoint(a: TrajectoryPoint, b: TrajectoryPoint): boolean {
  return a.x === b.x && a.y === b.y && a.scale === b.scale;
}

/** Smoothly sample a polyline; each segment is axis aligned or changes size in place. */
export function sampleTrajectory(points: readonly TrajectoryPoint[], progress: number): TrajectoryPoint {
  if (points.length === 0) return { x: 0, y: 0, scale: 0 };
  if (points.length === 1 || progress >= 1) return points.at(-1)!;
  const scaled = Math.max(0, progress) * (points.length - 1);
  const index = Math.floor(scaled);
  const start = points[index];
  const end = points[index + 1];
  const t = scaled - index;
  const eased = t * t * (3 - 2 * t);
  return {
    x: start.x + (end.x - start.x) * eased,
    y: start.y + (end.y - start.y) * eased,
    scale: start.scale + (end.scale - start.scale) * eased,
  };
}
