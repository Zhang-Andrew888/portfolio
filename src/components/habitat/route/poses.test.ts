import { describe, it, expect, vi } from 'vitest';
import { PerspectiveCamera, Vector3 } from 'three';
import type { HabitatAreaId, StageViewport, WorldPoint } from '../contracts';
import { FOV, overviewPose } from '../framing';
import { getHabitatLayout } from '../layout';
import type { RouteInsets, RoutePose, RouteStopId } from './contracts';
import { createGuidedRouteCameraPort } from './GuidedRouteCamera';
import { ROUTE_DEFINITION, ROUTE_STOP_ORDER } from './definition';
import { routeAreaExtents, routeClearanceHeight, routeControlInsets, sampleRoutePose, steadyRoutePose } from './poses';

const layout = getHabitatLayout();

// The stage region at the matrix sizes: a desktop, a tablet-ish window, both phones and phone landscape.
const SIZES: StageViewport[] = [
  { width: 1440, height: 900 },
  { width: 1440, height: 540 },
  { width: 1280, height: 800 },
  { width: 1280, height: 480 },
  { width: 844, height: 390 },
  { width: 667, height: 375 },
  { width: 375, height: 400 },
  { width: 390, height: 844 },
  { width: 375, height: 667 },
];
const NO_INSETS: RouteInsets = { top: 0, right: 0, bottom: 0, left: 0 };
const CORNER_INSETS: RouteInsets[] = [
  { top: 64, right: 0, bottom: 0, left: 0 },
  { top: 0, right: 72, bottom: 0, left: 0 },
  { top: 56, right: 56, bottom: 24, left: 16 },
];
type AreaStop = Exclude<RouteStopId, 'overview'>;
const STOP_AREAS: Record<AreaStop, HabitatAreaId> = {
  home: 'home',
  projects: 'projects',
  interests: 'interests',
  contact: 'contact',
};

const progressSteps = (count: number) => Array.from({ length: count + 1 }, (_, index) => index / count);
const distanceBetween = (a: WorldPoint, b: WorldPoint) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

/** Where a world point lands on screen for this pose, in normalized device coordinates. */
function project(pose: RoutePose, size: StageViewport, point: WorldPoint): Vector3 {
  const camera = new PerspectiveCamera(FOV, size.width / size.height, 0.1, 200);
  camera.position.set(...pose.position);
  camera.lookAt(...pose.target);
  camera.updateMatrixWorld();
  return new Vector3(...point).project(camera);
}

const pose = (size: StageViewport, progress: number, insets?: RouteInsets) =>
  sampleRoutePose(layout, size, progress, insets)!;

describe('measured camera insets', () => {
  it('uses injected clearance and reframes the same logical point when controls change', () => {
    let insets = NO_INSETS;
    let changed = () => {};
    const applyPose = vi.fn();
    const unsubscribe = vi.fn();
    const port = createGuidedRouteCameraPort({
      layout, viewport: () => SIZES[7], claimCamera: () => () => {}, applyPose,
      insets: () => insets,
      subscribeInsets(listener) { changed = listener; return unsubscribe; },
    });
    port.apply(0);
    expect(applyPose).toHaveBeenLastCalledWith(sampleRoutePose(layout, SIZES[7], 0, insets));
    insets = { top: 64, right: 0, bottom: 76, left: 0 };
    changed();
    expect(applyPose).toHaveBeenCalledTimes(2);
    expect(applyPose).toHaveBeenLastCalledWith(sampleRoutePose(layout, SIZES[7], 0, insets));
    port.dispose();
    expect(unsubscribe).toHaveBeenCalledOnce();
    changed();
    expect(applyPose).toHaveBeenCalledTimes(2);
  });
});

describe('measured control clearance', () => {
  it('reserves the occupied bottom edge in stage coordinates, including safe offsets', () => {
    expect(routeControlInsets(
      { left: 0, top: 0, right: 375, bottom: 667 },
      [{ left: 235, top: 591, right: 350, bottom: 635 }],
    )).toEqual({ top: 0, right: 0, bottom: 76, left: 0 });
  });
  it('ignores controls outside the stage', () => {
    expect(routeControlInsets(
      { left: 0, top: 200, right: 375, bottom: 600 },
      [{ left: 235, top: 620, right: 350, bottom: 664 }],
    )).toEqual(NO_INSETS);
  });
});

describe('steady views', () => {
  it('starts on the same overview the stage shows', () => {
    for (const size of SIZES) {
      const expected = overviewPose(layout, size)!;
      // The same view as the stage's, within floating-point rounding.
      for (const sampled of [pose(size, 0), steadyRoutePose(layout, size, 'overview')!]) {
        sampled.position.forEach((value, axis) => expect(value).toBeCloseTo(expected.position[axis], 9));
        expect(sampled.target).toEqual(expected.target);
      }
    }
  });

  it.each(SIZES)('returns exactly one pose through each hold at $width x $height', (size) => {
    for (const interval of ROUTE_DEFINITION.intervals) {
      if (interval.kind !== 'hold') continue;
      const expected = steadyRoutePose(layout, size, interval.stop)!;
      const last = interval.end - 1e-9;
      for (const progress of [interval.start, (interval.start + interval.end) / 2, last]) {
        expect(pose(size, progress), `${interval.stop} at ${progress}`).toEqual(expected);
      }
    }
  });

  it('ends on the contact view at progress 1, and clamps progress outside 0 to 1', () => {
    const size = SIZES[1];
    expect(pose(size, 1)).toEqual(steadyRoutePose(layout, size, 'contact'));
    expect(pose(size, 7)).toEqual(pose(size, 1));
    expect(pose(size, -3)).toEqual(pose(size, 0));
  });

  it('rejects progress that is not a finite number', () => {
    expect(() => sampleRoutePose(layout, SIZES[0], Number.NaN)).toThrow(RangeError);
    expect(() => sampleRoutePose(layout, SIZES[0], Number.POSITIVE_INFINITY)).toThrow(RangeError);
  });

  it.each(SIZES)('keeps every object of the area inside the frame at its stop at $width x $height', (size) => {
    for (const [stop, area] of Object.entries(STOP_AREAS)) {
      const steady = steadyRoutePose(layout, size, stop as RouteStopId)!;
      for (const object of layout.objects.filter((candidate) => candidate.area === area)) {
        const { x, y, z } = project(steady, size, object.rest.position);
        expect(Math.abs(x), `${object.id} x`).toBeLessThan(1);
        expect(Math.abs(y), `${object.id} y`).toBeLessThan(1);
        expect(z, `${object.id} in front`).toBeLessThan(1);
      }
    }
  });

  it('keeps all seven project pictures and every interest token in frame on a phone', () => {
    const phone = { width: 375, height: 667 };
    const pictures = layout.objects.filter((object) => object.id.startsWith('project:'));
    const tokens = layout.objects.filter((object) => object.id.startsWith('interest:'));
    expect(pictures).toHaveLength(7);
    expect(tokens.length).toBeGreaterThan(0);
    for (const [stop, group] of [['projects', pictures], ['interests', tokens]] as const) {
      const steady = steadyRoutePose(layout, phone, stop)!;
      for (const object of group) {
        const { x, y } = project(steady, phone, object.rest.position);
        expect(Math.abs(x), object.id).toBeLessThan(1);
        expect(Math.abs(y), object.id).toBeLessThan(1);
      }
    }
  });

  it.each(CORNER_INSETS)('keeps the area clear of the reserved edges for insets %j', (insets) => {
    for (const size of SIZES) {
      for (const [stop, area] of Object.entries(STOP_AREAS)) {
        const steady = steadyRoutePose(layout, size, stop as RouteStopId, insets)!;
        for (const point of routeAreaExtents(layout, area)) {
          const object = { id: `${stop} envelope` };
          const { x, y } = project(steady, size, point);
          const [left, right] = [-1 + (2 * insets.left) / size.width, 1 - (2 * insets.right) / size.width];
          const [bottom, top] = [-1 + (2 * insets.bottom) / size.height, 1 - (2 * insets.top) / size.height];
          expect(x, `${object.id} left`).toBeGreaterThan(left);
          expect(x, `${object.id} right`).toBeLessThan(right);
          expect(y, `${object.id} bottom`).toBeGreaterThan(bottom);
          expect(y, `${object.id} top`).toBeLessThan(top);
        }
      }
    }
  });

  it('keeps the whole cage inside the reserved edges at the overview', () => {
    const size = { width: 375, height: 667 };
    const insets = CORNER_INSETS[0];
    const steady = steadyRoutePose(layout, size, 'overview', insets)!;
    const { width, depth } = layout.cage;
    for (const x of [-width / 2, width / 2]) {
      for (const z of [-depth / 2, depth / 2]) {
        const { y } = project(steady, size, [x, 0, z]);
        expect(y).toBeLessThan(1 - (2 * insets.top) / size.height);
      }
    }
  });

  it('frames a phone higher than a desktop at every area stop', () => {
    const elevation = (size: StageViewport, stop: RouteStopId) => {
      const { position, target } = steadyRoutePose(layout, size, stop)!;
      return (position[1] - target[1]) / distanceBetween(position, target);
    };
    for (const stop of ROUTE_STOP_ORDER) {
      expect(elevation({ width: 375, height: 667 }, stop)).toBeGreaterThan(elevation({ width: 1280, height: 800 }, stop));
    }
  });
});

describe('travel between views', () => {
  it.each(SIZES)('starts each travel on the previous steady pose and ends on the next at $width x $height', (size) => {
    for (const interval of ROUTE_DEFINITION.intervals) {
      if (interval.kind !== 'travel') continue;
      const [from, to] = [steadyRoutePose(layout, size, interval.from)!, steadyRoutePose(layout, size, interval.to)!];
      expect(pose(size, interval.start)).toEqual(from);
      const nearEnd = pose(size, interval.end - 1e-9);
      nearEnd.position.forEach((value, axis) => expect(value).toBeCloseTo(to.position[axis], 5));
      nearEnd.target.forEach((value, axis) => expect(value).toBeCloseTo(to.target[axis], 5));
    }
  });

  it.each(SIZES)('moves continuously, with no cuts, at $width x $height', (size) => {
    const samples = progressSteps(4000).map((progress) => pose(size, progress));
    for (let index = 1; index < samples.length; index++) {
      expect(distanceBetween(samples[index].position, samples[index - 1].position)).toBeLessThan(0.5);
      expect(distanceBetween(samples[index].target, samples[index - 1].target)).toBeLessThan(0.5);
    }
  });

  it('eases into and out of each steady view without a kink', () => {
    const size = SIZES[1];
    for (const interval of ROUTE_DEFINITION.intervals) {
      if (interval.kind !== 'travel') continue;
      const length = interval.end - interval.start;
      const [first, second] = [pose(size, interval.start + length * 0.001), pose(size, interval.start + length * 0.002)];
      const [middleA, middleB] = [pose(size, interval.start + length * 0.5), pose(size, interval.start + length * 0.501)];
      expect(distanceBetween(first.position, second.position)).toBeLessThan(
        distanceBetween(middleA.position, middleB.position),
      );
    }
  });

  it.each(SIZES)('retraces exactly the same path in reverse at $width x $height', (size) => {
    const steps = progressSteps(1000);
    const forward = steps.map((progress) => pose(size, progress));
    const backward = [...steps].reverse().map((progress) => pose(size, progress)).reverse();
    expect(backward).toEqual(forward);
  });

  it('does not depend on elapsed time or on earlier samples', () => {
    vi.useFakeTimers();
    try {
      const size = SIZES[2];
      const first = pose(size, 0.33);
      pose(size, 0.9);
      vi.advanceTimersByTime(60_000);
      expect(pose(size, 0.33)).toEqual(first);
    } finally {
      vi.useRealTimers();
    }
  });

  it('never looks straight up or down and keeps the target apart from the camera', () => {
    for (const size of SIZES) {
      for (const insets of [NO_INSETS, ...CORNER_INSETS]) {
        for (const progress of progressSteps(1000)) {
          const { position, target } = pose(size, progress, insets);
          const separation = distanceBetween(position, target);
          expect(separation, `${progress}`).toBeGreaterThan(3);
          expect(Math.abs(position[1] - target[1]) / separation, `${progress}`).toBeLessThan(0.97);
          expect([...position, ...target].every(Number.isFinite)).toBe(true);
        }
      }
    }
  });

  it('keeps the camera above every object envelope for the whole route', () => {
    const clearance = routeClearanceHeight(layout);
    expect(clearance).toBeGreaterThan(Math.max(...layout.objects.map((object) => object.rest.position[1])));
    for (const size of SIZES) {
      for (const insets of [NO_INSETS, ...CORNER_INSETS]) {
        for (const progress of progressSteps(1000)) {
          expect(pose(size, progress, insets).position[1], `${size.width}x${size.height} at ${progress}`).toBeGreaterThan(clearance);
        }
      }
    }
  });

  it('keeps an object of the area being left or reached, or the central floor, in frame through every transition', () => {
    // Projection of rest positions only: it does not establish what is actually occluded on screen.
    for (const size of SIZES) {
      for (const interval of ROUTE_DEFINITION.intervals) {
        if (interval.kind !== 'travel') continue;
        const areas = [interval.from, interval.to].filter((stop) => stop !== 'overview').map((stop) => STOP_AREAS[stop as AreaStop]);
        const landmarks: WorldPoint[] = [
          layout.overview.target,
          ...layout.objects.filter((object) => areas.includes(object.area)).map((object) => object.rest.position),
        ];
        for (const local of progressSteps(50)) {
          const sample = pose(size, interval.start + (interval.end - interval.start) * Math.min(local, 0.999999));
          const visible = landmarks.some((point) => {
            const { x, y, z } = project(sample, size, point);
            return Math.abs(x) < 1 && Math.abs(y) < 1 && z < 1;
          });
          expect(visible, `${interval.from} to ${interval.to} at ${local} on ${size.width}x${size.height}`).toBe(true);
        }
      }
    }
  });
});

describe('framing extents', () => {
  it('covers each area floor and every object in it with room around the object', () => {
    for (const area of Object.keys(STOP_AREAS) as HabitatAreaId[]) {
      const points = routeAreaExtents(layout, area);
      const { bounds } = layout.areas[area];
      for (const [x, z] of [[bounds.minX, bounds.minZ], [bounds.maxX, bounds.minZ], [bounds.minX, bounds.maxZ], [bounds.maxX, bounds.maxZ]]) {
        expect(points.some((point) => point[0] === x && point[2] === z && point[1] === layout.cage.floorY)).toBe(true);
      }
      for (const object of layout.objects.filter((candidate) => candidate.area === area)) {
        const [x, y, z] = object.rest.position;
        expect(Math.min(...points.map((point) => point[0]))).toBeLessThan(x);
        expect(Math.max(...points.map((point) => point[0]))).toBeGreaterThan(x);
        expect(Math.max(...points.map((point) => point[1]))).toBeGreaterThan(y);
        expect(Math.min(...points.map((point) => point[2]))).toBeLessThan(z);
        expect(Math.max(...points.map((point) => point[2]))).toBeGreaterThan(z);
      }
    }
  });

  it('reaches the top of a footprint object such as the hideaway', () => {
    const hideaway = layout.objects.find((object) => object.id === 'home:hideaway')!;
    const tops = routeAreaExtents(layout, 'home').filter(
      (point) => point[0] === hideaway.footprint!.minX && point[2] === hideaway.footprint!.minZ,
    );
    expect(Math.max(...tops.map((point) => point[1]))).toBeGreaterThan(1.3);
  });
});

describe('unusable input', () => {
  it.each([
    [0, 0],
    [0, 600],
    [800, 0],
    [-5, 400],
    [Number.NaN, 400],
    [400, Number.POSITIVE_INFINITY],
  ])('has no pose for a viewport of %s x %s', (width, height) => {
    expect(sampleRoutePose(layout, { width, height }, 0.5)).toBeNull();
    expect(steadyRoutePose(layout, { width, height }, 'home')).toBeNull();
  });

  it('has no pose when the insets leave no usable frame', () => {
    expect(sampleRoutePose(layout, { width: 375, height: 400 }, 0.5, { top: 0, right: 0, bottom: 0, left: 400 })).toBeNull();
  });

  it.each([-1, Number.NaN, Number.POSITIVE_INFINITY])('rejects an inset of %s as a caller bug', (value) => {
    expect(() => sampleRoutePose(layout, SIZES[0], 0.5, { ...NO_INSETS, top: value })).toThrow(RangeError);
  });

  it('hands out poses that can be changed without changing later samples', () => {
    const first = pose(SIZES[0], 0.5);
    (first.position as unknown as number[])[0] = 1e6;
    (first.target as unknown as number[])[1] = 1e6;
    const second = pose(SIZES[0], 0.5);
    expect(second.position[0]).not.toBe(1e6);
    expect(second.target[1]).not.toBe(1e6);
  });
});
