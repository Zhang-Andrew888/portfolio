import { describe, it, expect } from 'vitest';
import type { RouteDefinition, RouteInterval } from './contracts';
import {
  ROUTE_DEFINITION,
  ROUTE_STOP_ORDER,
  buildRouteIntervals,
  locateProgress,
  nearestStop,
  normalizeProgress,
  validateRouteDefinition,
} from './definition';

const BOUNDARIES = [0, 0.08, 0.2, 0.3, 0.4, 0.65, 0.76, 0.85, 0.94, 1];

/** A copy of the approved route that a test can break in exactly one way. */
function cloneRoute(): { stops: string[]; intervals: RouteInterval[] } {
  return {
    stops: [...ROUTE_DEFINITION.stops],
    intervals: ROUTE_DEFINITION.intervals.map((interval) => ({ ...interval })) as RouteInterval[],
  };
}

const asDefinition = (route: { stops: string[]; intervals: RouteInterval[] }) => route as unknown as RouteDefinition;

describe('the approved route', () => {
  it('visits overview, Home, projects, interests and contact in that order', () => {
    expect(ROUTE_STOP_ORDER).toEqual(['overview', 'home', 'projects', 'interests', 'contact']);
    expect(ROUTE_DEFINITION.stops).toEqual(ROUTE_STOP_ORDER);
  });

  it('alternates five holds and four travels, starting and ending with a hold', () => {
    expect(ROUTE_DEFINITION.intervals.map((interval) => interval.kind)).toEqual([
      'hold',
      'travel',
      'hold',
      'travel',
      'hold',
      'travel',
      'hold',
      'travel',
      'hold',
    ]);
  });

  it('uses exactly the approved progress boundaries', () => {
    const { intervals } = ROUTE_DEFINITION;
    expect([intervals[0].start, ...intervals.map((interval) => interval.end)]).toEqual(BOUNDARIES);
  });

  it('ties each travel to the stops on either side of it', () => {
    const travels = ROUTE_DEFINITION.intervals.filter((interval) => interval.kind === 'travel');
    expect(travels.map((interval) => (interval.kind === 'travel' ? [interval.from, interval.to] : []))).toEqual([
      ['overview', 'home'],
      ['home', 'projects'],
      ['projects', 'interests'],
      ['interests', 'contact'],
    ]);
  });

  it('gives the projects the longest hold, and every hold a nonzero length', () => {
    const holds = ROUTE_DEFINITION.intervals.filter((interval) => interval.kind === 'hold');
    const lengths = holds.map((interval) => interval.end - interval.start);
    const projects = holds.find((interval) => interval.kind === 'hold' && interval.stop === 'projects');
    expect(lengths.every((length) => length > 0)).toBe(true);
    for (const hold of holds) {
      if (hold !== projects) expect(projects!.end - projects!.start).toBeGreaterThan(hold.end - hold.start);
    }
  });

  it('passes its own validation', () => {
    expect(() => validateRouteDefinition(ROUTE_DEFINITION)).not.toThrow();
  });

  it('is frozen so nothing can retune it at runtime', () => {
    expect(Object.isFrozen(ROUTE_DEFINITION)).toBe(true);
    expect(Object.isFrozen(ROUTE_DEFINITION.intervals)).toBe(true);
    expect(Object.isFrozen(ROUTE_DEFINITION.intervals[0])).toBe(true);
  });
});

describe('buildRouteIntervals', () => {
  it('turns whole-number weights into exact decimal boundaries', () => {
    const intervals = buildRouteIntervals([8, 12, 10, 10, 25, 11, 9, 9, 6]);
    expect([intervals[0].start, ...intervals.map((interval) => interval.end)]).toEqual(BOUNDARIES);
  });

  it('scales weights that do not total 100', () => {
    const intervals = buildRouteIntervals([1, 1, 1, 1, 2, 1, 1, 1, 1]);
    expect(intervals[8].end).toBe(1);
    expect(intervals[4].end - intervals[4].start).toBeCloseTo(0.2, 12);
  });

  it('rejects the wrong number of weights', () => {
    expect(() => buildRouteIntervals([1, 2, 3])).toThrow(/nine/i);
  });

  it('rejects zero, negative and nonfinite weights', () => {
    for (const bad of [0, -1, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(() => buildRouteIntervals([8, 12, 10, 10, bad, 11, 9, 9, 6])).toThrow(/weight/i);
    }
  });
});

describe('validateRouteDefinition', () => {
  it('rejects a missing stop', () => {
    const route = cloneRoute();
    route.stops.splice(3, 1);
    expect(() => validateRouteDefinition(asDefinition(route))).toThrow(/interests/);
  });

  it('rejects a duplicate stop', () => {
    const route = cloneRoute();
    route.stops[3] = 'projects';
    expect(() => validateRouteDefinition(asDefinition(route))).toThrow(/duplicate.*projects/i);
  });

  it('rejects stops out of order', () => {
    const route = cloneRoute();
    [route.stops[1], route.stops[2]] = [route.stops[2], route.stops[1]];
    expect(() => validateRouteDefinition(asDefinition(route))).toThrow(/order/i);
  });

  it('rejects the wrong number of intervals', () => {
    const route = cloneRoute();
    route.intervals.pop();
    expect(() => validateRouteDefinition(asDefinition(route))).toThrow(/nine/i);
  });

  it('rejects intervals that do not alternate hold and travel', () => {
    const route = cloneRoute();
    route.intervals[1] = { kind: 'hold', stop: 'home', start: 0.08, end: 0.2 };
    expect(() => validateRouteDefinition(asDefinition(route))).toThrow(/interval 1/i);
  });

  it('rejects a hold that is not at its own stop', () => {
    const route = cloneRoute();
    route.intervals[2] = { kind: 'hold', stop: 'projects', start: 0.2, end: 0.3 };
    expect(() => validateRouteDefinition(asDefinition(route))).toThrow(/interval 2/i);
  });

  it('rejects a travel that does not join its neighbouring stops', () => {
    const route = cloneRoute();
    route.intervals[3] = { kind: 'travel', from: 'home', to: 'contact', start: 0.3, end: 0.4 };
    expect(() => validateRouteDefinition(asDefinition(route))).toThrow(/interval 3/i);
  });

  it('rejects a route that does not start at 0', () => {
    const route = cloneRoute();
    route.intervals[0] = { ...route.intervals[0], start: 0.01 } as RouteInterval;
    expect(() => validateRouteDefinition(asDefinition(route))).toThrow(/start at 0/i);
  });

  it('rejects a route that does not end at 1', () => {
    const route = cloneRoute();
    route.intervals[8] = { ...route.intervals[8], end: 0.99 } as RouteInterval;
    expect(() => validateRouteDefinition(asDefinition(route))).toThrow(/end at 1/i);
  });

  it('rejects a gap between intervals', () => {
    const route = cloneRoute();
    route.intervals[4] = { ...route.intervals[4], start: 0.41 } as RouteInterval;
    expect(() => validateRouteDefinition(asDefinition(route))).toThrow(/interval 4.*0\.3|gap/i);
  });

  it('rejects overlapping intervals', () => {
    const route = cloneRoute();
    route.intervals[4] = { ...route.intervals[4], start: 0.35 } as RouteInterval;
    expect(() => validateRouteDefinition(asDefinition(route))).toThrow(/interval 4/i);
  });

  it('rejects a zero-length interval', () => {
    const route = cloneRoute();
    route.intervals[2] = { ...route.intervals[2], end: 0.2 } as RouteInterval;
    expect(() => validateRouteDefinition(asDefinition(route))).toThrow(/interval 2.*length/i);
  });

  it('rejects an interval that runs backwards', () => {
    const route = cloneRoute();
    route.intervals[2] = { ...route.intervals[2], end: 0.1 } as RouteInterval;
    expect(() => validateRouteDefinition(asDefinition(route))).toThrow(/interval 2/i);
  });

  it('rejects nonfinite boundaries', () => {
    for (const bad of [Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY]) {
      const route = cloneRoute();
      route.intervals[4] = { ...route.intervals[4], end: bad } as RouteInterval;
      expect(() => validateRouteDefinition(asDefinition(route))).toThrow(/finite/i);
    }
  });

  it('rejects a project hold that is not longer than every other hold', () => {
    const route = cloneRoute();
    // Shorten the projects hold to 0.09 and give the time to the Home hold, which is now the longest.
    route.intervals[2] = { ...route.intervals[2], end: 0.3 } as RouteInterval;
    route.intervals[3] = { ...route.intervals[3], start: 0.3, end: 0.31 } as RouteInterval;
    route.intervals[4] = { ...route.intervals[4], start: 0.31, end: 0.4 } as RouteInterval;
    route.intervals[5] = { ...route.intervals[5], start: 0.4 } as RouteInterval;
    expect(() => validateRouteDefinition(asDefinition(route))).toThrow(/projects.*longest/i);
  });

  it('rejects a project hold that only ties the longest other hold', () => {
    const route = buildRouteIntervals([8, 12, 25, 10, 25, 11, 9, 0.5, 0.5]);
    expect(() =>
      validateRouteDefinition(asDefinition({ stops: [...ROUTE_STOP_ORDER], intervals: [...route] })),
    ).toThrow(/projects.*longest/i);
  });
});

describe('normalizeProgress', () => {
  it('passes valid progress through unchanged', () => {
    expect(normalizeProgress(0)).toBe(0);
    expect(normalizeProgress(0.4)).toBe(0.4);
    expect(normalizeProgress(1)).toBe(1);
  });

  it('clamps finite values outside the route to its ends', () => {
    expect(normalizeProgress(-0.5)).toBe(0);
    expect(normalizeProgress(1.0001)).toBe(1);
    expect(normalizeProgress(-1e9)).toBe(0);
    expect(normalizeProgress(1e9)).toBe(1);
  });

  it('turns negative zero into zero', () => {
    expect(Object.is(normalizeProgress(-0), 0)).toBe(true);
  });

  it('rejects values that are not finite numbers', () => {
    for (const bad of [Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY]) {
      expect(() => normalizeProgress(bad)).toThrow(RangeError);
    }
    expect(() => normalizeProgress('0.5' as unknown as number)).toThrow(RangeError);
    expect(() => normalizeProgress(undefined as unknown as number)).toThrow(RangeError);
  });
});

describe('locateProgress', () => {
  it('finds the overview hold at the very start', () => {
    expect(locateProgress(0)).toMatchObject({ index: 0, kind: 'hold', stop: 'overview', local: 0 });
  });

  it('places a boundary in the interval that begins there', () => {
    expect(locateProgress(0.08)).toMatchObject({ index: 1, kind: 'travel', from: 'overview', to: 'home', local: 0 });
    expect(locateProgress(0.2)).toMatchObject({ index: 2, kind: 'hold', stop: 'home', local: 0 });
    expect(locateProgress(0.4)).toMatchObject({ index: 4, kind: 'hold', stop: 'projects', local: 0 });
    expect(locateProgress(0.94)).toMatchObject({ index: 8, kind: 'hold', stop: 'contact', local: 0 });
  });

  it('keeps the value just before a boundary in the earlier interval', () => {
    const before = locateProgress(0.08 - 1e-9);
    expect(before.index).toBe(0);
    expect(before.local).toBeGreaterThan(0.999);
    expect(before.local).toBeLessThan(1);
  });

  it('puts the end of the route at the end of the contact hold', () => {
    expect(locateProgress(1)).toMatchObject({ index: 8, kind: 'hold', stop: 'contact', local: 1 });
  });

  it('reports the share of the interval already covered', () => {
    expect(locateProgress(0.14).local).toBeCloseTo(0.5, 12);
    expect(locateProgress(0.525).local).toBeCloseTo(0.5, 12);
  });

  it('clamps out-of-range progress to the route ends', () => {
    expect(locateProgress(-3)).toEqual(locateProgress(0));
    expect(locateProgress(7)).toEqual(locateProgress(1));
  });

  it('rejects nonfinite progress', () => {
    expect(() => locateProgress(Number.NaN)).toThrow(RangeError);
    expect(() => locateProgress(Number.POSITIVE_INFINITY)).toThrow(RangeError);
  });

  it('gives the same answer for the same progress every time', () => {
    expect(locateProgress(0.7)).toEqual(locateProgress(0.7));
  });
});

describe('nearestStop', () => {
  it('names the stop whose hold midpoint is closest', () => {
    expect(nearestStop(0)).toBe('overview');
    expect(nearestStop(0.04)).toBe('overview');
    expect(nearestStop(0.25)).toBe('home');
    expect(nearestStop(0.525)).toBe('projects');
    expect(nearestStop(0.805)).toBe('interests');
    expect(nearestStop(0.97)).toBe('contact');
    expect(nearestStop(1)).toBe('contact');
  });

  it('chooses the earlier stop when progress is exactly between two midpoints', () => {
    // Hold midpoints: .04, .25, .525, .805, .97.
    expect(nearestStop((0.04 + 0.25) / 2)).toBe('overview');
    expect(nearestStop((0.25 + 0.525) / 2)).toBe('home');
    expect(nearestStop((0.525 + 0.805) / 2)).toBe('projects');
    expect(nearestStop((0.805 + 0.97) / 2)).toBe('interests');
  });

  it('chooses the later stop just past a tie', () => {
    expect(nearestStop((0.04 + 0.25) / 2 + 1e-6)).toBe('home');
    expect(nearestStop((0.805 + 0.97) / 2 + 1e-6)).toBe('contact');
  });

  it('chooses the earlier stop just before a tie', () => {
    expect(nearestStop((0.04 + 0.25) / 2 - 1e-6)).toBe('overview');
  });

  it('is not pulled to a stop by the edge of its hold alone', () => {
    // 0.39 is still inside the travel to projects; Home's midpoint (.25) is 0.14 away, projects' (.525) is 0.135.
    expect(nearestStop(0.39)).toBe('projects');
    expect(nearestStop(0.38)).toBe('home');
  });

  it('clamps out-of-range progress and rejects nonfinite progress', () => {
    expect(nearestStop(-5)).toBe('overview');
    expect(nearestStop(5)).toBe('contact');
    expect(() => nearestStop(Number.NaN)).toThrow(RangeError);
  });
});
