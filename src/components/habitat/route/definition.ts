import type { RouteDefinition, RouteInterval, RouteLocation, RouteStopId } from './contracts';

/** The one order the tour visits the areas in. */
export const ROUTE_STOP_ORDER: readonly RouteStopId[] = Object.freeze([
  'overview',
  'home',
  'projects',
  'interests',
  'contact',
]);

/**
 * Share of the tour each interval gets: hold, travel, hold, travel, and so on, ending on a hold. These are
 * provisional blockout measurements for route review. Only the total's proportions matter, and the projects
 * hold must stay the longest.
 */
const PROVISIONAL_WEIGHTS: readonly number[] = [8, 12, 10, 10, 25, 11, 9, 9, 6];

const INTERVAL_COUNT = ROUTE_STOP_ORDER.length * 2 - 1;
// Progress this close to the middle between two stops counts as a tie, which goes to the earlier stop.
const TIE_TOLERANCE = 1e-9;

/** Turns weights into intervals that tile 0 to 1. Whole-number weights give exact decimal boundaries. */
export function buildRouteIntervals(weights: readonly number[]): RouteInterval[] {
  if (weights.length !== INTERVAL_COUNT) {
    throw new Error(`The route needs nine interval weights, got ${weights.length}.`);
  }
  weights.forEach((weight, index) => {
    if (!Number.isFinite(weight) || weight <= 0) {
      throw new Error(`Route interval ${index} needs a finite weight above 0, got ${weight}.`);
    }
  });
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  let covered = 0;
  return weights.map((weight, index): RouteInterval => {
    const start = covered / total;
    covered += weight;
    const end = covered / total;
    const stop = Math.floor(index / 2);
    return index % 2 === 0
      ? { kind: 'hold', stop: ROUTE_STOP_ORDER[stop], start, end }
      : { kind: 'travel', from: ROUTE_STOP_ORDER[stop], to: ROUTE_STOP_ORDER[stop + 1], start, end };
  });
}

/** Throws a developer error that names what is wrong, unless the route is a complete, ordered, gap-free tour. */
export function validateRouteDefinition(definition: RouteDefinition): void {
  const { stops, intervals } = definition;

  const seen = new Set<RouteStopId>();
  for (const stop of stops) {
    if (seen.has(stop)) throw new Error(`The route has a duplicate stop: ${stop} is listed twice.`);
    seen.add(stop);
  }
  const missing = ROUTE_STOP_ORDER.filter((stop) => !seen.has(stop));
  if (missing.length > 0 || stops.length !== ROUTE_STOP_ORDER.length) {
    throw new Error(`The route is missing stops: ${missing.join(', ') || 'unknown stop listed'}.`);
  }
  if (stops.some((stop, index) => stop !== ROUTE_STOP_ORDER[index])) {
    throw new Error(`The route stops must be in order: ${ROUTE_STOP_ORDER.join(', ')}.`);
  }

  if (intervals.length !== INTERVAL_COUNT) {
    throw new Error(`The route needs nine intervals, got ${intervals.length}.`);
  }
  intervals.forEach((interval, index) => {
    const stop = Math.floor(index / 2);
    if (index % 2 === 0) {
      if (interval.kind !== 'hold' || interval.stop !== stops[stop]) {
        throw new Error(`Route interval ${index} must hold at ${stops[stop]}.`);
      }
    } else if (interval.kind !== 'travel' || interval.from !== stops[stop] || interval.to !== stops[stop + 1]) {
      throw new Error(`Route interval ${index} must travel from ${stops[stop]} to ${stops[stop + 1]}.`);
    }

    if (!Number.isFinite(interval.start) || !Number.isFinite(interval.end)) {
      throw new Error(`Route interval ${index} needs finite boundaries.`);
    }
    if (index === 0) {
      if (interval.start !== 0) throw new Error(`The route must start at 0, not ${interval.start}.`);
    } else {
      const previousEnd = intervals[index - 1].end;
      if (interval.start > previousEnd) {
        throw new Error(`Route interval ${index} leaves a gap: it starts at ${interval.start}, the previous ends at ${previousEnd}.`);
      }
      if (interval.start < previousEnd) {
        throw new Error(`Route interval ${index} overlaps: it starts at ${interval.start}, the previous ends at ${previousEnd}.`);
      }
    }
    if (interval.end <= interval.start) {
      throw new Error(`Route interval ${index} has no length: ${interval.start} to ${interval.end}.`);
    }
  });
  const finalEnd = intervals[INTERVAL_COUNT - 1].end;
  if (finalEnd !== 1) throw new Error(`The route must end at 1, not ${finalEnd}.`);

  const holds = intervals.filter((interval) => interval.kind === 'hold');
  const length = (interval: RouteInterval) => interval.end - interval.start;
  const projects = holds.find((hold) => hold.kind === 'hold' && hold.stop === 'projects');
  if (!projects || holds.some((hold) => hold !== projects && length(hold) >= length(projects))) {
    throw new Error('The projects hold must be the longest of the holds.');
  }
}

function createRouteDefinition(weights: readonly number[]): RouteDefinition {
  const definition: RouteDefinition = {
    stops: ROUTE_STOP_ORDER,
    intervals: Object.freeze(buildRouteIntervals(weights).map((interval) => Object.freeze(interval))),
  };
  validateRouteDefinition(definition);
  return Object.freeze(definition);
}

/** The approved tour. An invalid edit fails as soon as this module loads, in tests and in the build. */
export const ROUTE_DEFINITION: RouteDefinition = createRouteDefinition(PROVISIONAL_WEIGHTS);

/** A finite progress clamped to [0, 1]. Anything that is not a finite number is a bug in the caller. */
export function normalizeProgress(progress: number): number {
  if (typeof progress !== 'number' || !Number.isFinite(progress)) {
    throw new RangeError(`Route progress must be a finite number, got ${String(progress)}.`);
  }
  return Math.min(1, Math.max(0, progress)) + 0;
}

/** The interval a progress falls in. Each interval includes its start; the route's end belongs to the last one. */
export function locateProgress(progress: number): RouteLocation {
  const value = normalizeProgress(progress);
  const { intervals } = ROUTE_DEFINITION;
  const last = intervals.length - 1;
  const index = intervals.findIndex((interval, at) => at === last || value < interval.end);
  const interval = intervals[index];
  return { ...interval, index, local: (value - interval.start) / (interval.end - interval.start) };
}

/** The stop whose steady view is nearest to this progress, measured to the middle of each hold. A tie goes to the earlier stop. */
export function nearestStop(progress: number): RouteStopId {
  const value = normalizeProgress(progress);
  const middles = ROUTE_DEFINITION.intervals
    .filter((interval) => interval.kind === 'hold')
    .map((hold) => (hold.start + hold.end) / 2);
  const index = middles.findIndex(
    (middle, at) => at === middles.length - 1 || value <= (middle + middles[at + 1]) / 2 + TIE_TOLERANCE,
  );
  return ROUTE_STOP_ORDER[index];
}
