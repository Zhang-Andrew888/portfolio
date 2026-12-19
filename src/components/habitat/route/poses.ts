import type { Footprint, HabitatAreaId, HabitatLayout, StageViewport, WorldPoint } from '../contracts';
import { FOV, MARGIN, overviewPose } from '../framing';
import type { RouteInsets, RoutePose, RouteStopId } from './contracts';
import { locateProgress } from './definition';

type AreaStop = Exclude<RouteStopId, 'overview'>;

/**
 * How the camera looks at each area: its heading (0 looks straight back from the front of the cage, positive
 * swings the camera to the right) and its pitch above the floor on a phone and on a desktop. The pitch eases
 * between the two with the frame's aspect, and a phone sits higher so it can stay wider. Provisional blockout
 * values for route review.
 */
const AREA_VIEWS: Record<AreaStop, { area: HabitatAreaId; yaw: number; pitch: { phone: number; desktop: number } }> = {
  home: { area: 'home', yaw: 28, pitch: { phone: 62, desktop: 42 } },
  projects: { area: 'projects', yaw: 0, pitch: { phone: 62, desktop: 40 } },
  interests: { area: 'interests', yaw: -18, pitch: { phone: 66, desktop: 48 } },
  contact: { area: 'contact', yaw: -55, pitch: { phone: 62, desktop: 42 } },
};

// Frames at or below this aspect (width / height) use the phone pitch; at or above the upper value, the desktop pitch.
const PHONE_ASPECT = 1;
const DESKTOP_ASPECT = 2;
// Conservative sizes: no object extends further than this from where it rests, and a footprint object is at most this tall.
const OBJECT_RADIUS = 0.5;
const FOOTPRINT_HEIGHT = 1.6;
// Headroom above the tallest object, for the camera to stay clear of, and for the overview (the same headroom the stage's overview keeps).
const CLEARANCE_MARGIN = 0.5;
// Closest the camera may sit to anything it must keep in frame, and to its look target.
const NEAR_CLEARANCE = 1;
const MIN_DISTANCE = 4;
// The usable frame must keep at least this much of the screen's width and height (full frame is 2), after margins.
const MIN_FRAME = 0.5;

interface Box {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
}

/** A camera on a sphere around its look target. Travel moves along these, so the camera always faces its target. */
interface Orbit {
  target: WorldPoint;
  /** Radians. */
  yaw: number;
  /** Radians above the floor. */
  pitch: number;
  distance: number;
}

interface Frame {
  left: number;
  right: number;
  bottom: number;
  top: number;
}

const degrees = (value: number) => (value * Math.PI) / 180;
const usable = (size: StageViewport) =>
  Number.isFinite(size.width) && Number.isFinite(size.height) && size.width > 0 && size.height > 0;
const mix = (a: number, b: number, amount: number) => a * (1 - amount) + b * amount;
const smootherstep = (t: number) => t * t * t * (t * (6 * t - 15) + 10);

function boxCorners(box: Box): WorldPoint[] {
  return [box.minX, box.maxX].flatMap((x) =>
    [box.minY, box.maxY].flatMap((y) => [box.minZ, box.maxZ].map((z): WorldPoint => [x, y, z])),
  );
}

/** The tallest the stage's objects reach, as a conservative height for the camera to stay above. */
export function routeClearanceHeight(layout: HabitatLayout): number {
  const { wallHeight, floorY } = layout.cage;
  const tops = layout.objects.map((object) =>
    Math.max(object.rest.position[1] + OBJECT_RADIUS, object.footprint ? floorY + FOOTPRINT_HEIGHT : floorY),
  );
  return Math.max(wallHeight, ...tops) + CLEARANCE_MARGIN;
}

/**
 * Points the camera must keep in frame for an area: the corners of its floor, a box around every object's
 * rest position, and the full footprint and height of objects that stand on the floor. Derived from the
 * shared layout only. It is a framing envelope, not the shape of any mesh.
 */
export function routeAreaExtents(layout: HabitatLayout, area: HabitatAreaId): WorldPoint[] {
  const { floorY } = layout.cage;
  const { bounds } = layout.areas[area];
  const boxes: Box[] = [{ ...bounds, minY: floorY, maxY: floorY }];
  for (const object of layout.objects.filter((candidate) => candidate.area === area)) {
    const [x, y, z] = object.rest.position;
    const box: Box = {
      minX: x - OBJECT_RADIUS,
      maxX: x + OBJECT_RADIUS,
      minY: Math.max(floorY, y - OBJECT_RADIUS),
      maxY: y + OBJECT_RADIUS,
      minZ: z - OBJECT_RADIUS,
      maxZ: z + OBJECT_RADIUS,
    };
    const footprint: Footprint | null = object.footprint;
    if (footprint) {
      box.minX = Math.min(box.minX, footprint.minX);
      box.maxX = Math.max(box.maxX, footprint.maxX);
      box.minZ = Math.min(box.minZ, footprint.minZ);
      box.maxZ = Math.max(box.maxZ, footprint.maxZ);
      box.minY = floorY;
      box.maxY = Math.max(box.maxY, floorY + FOOTPRINT_HEIGHT);
    }
    boxes.push(box);
  }
  return boxes.flatMap(boxCorners);
}

/** The volume the stage's overview keeps in frame: the cage's floor corners and the top of everything in it. */
function overviewExtents(layout: HabitatLayout): WorldPoint[] {
  const { width, depth, wallHeight, floorY } = layout.cage;
  const top = Math.max(wallHeight, ...layout.objects.map((object) => object.rest.position[1])) + CLEARANCE_MARGIN;
  return boxCorners({ minX: -width / 2, maxX: width / 2, minY: floorY, maxY: top, minZ: -depth / 2, maxZ: depth / 2 });
}

function checkInsets(insets: RouteInsets): void {
  for (const [edge, value] of Object.entries(insets)) {
    if (!Number.isFinite(value) || value < 0) {
      throw new RangeError(`Route inset ${edge} must be a finite number of pixels, 0 or more, got ${String(value)}.`);
    }
  }
}

/** The part of the screen, in normalized device coordinates, that subjects must stay inside. Null when too little is left. */
function usableFrame(size: StageViewport, insets: RouteInsets): Frame | null {
  const frame: Frame = {
    left: -1 + (2 * insets.left) / size.width + MARGIN,
    right: 1 - (2 * insets.right) / size.width - MARGIN,
    bottom: -1 + (2 * insets.bottom) / size.height + MARGIN,
    top: 1 - (2 * insets.top) / size.height - MARGIN,
  };
  return frame.right - frame.left < MIN_FRAME || frame.top - frame.bottom < MIN_FRAME ? null : frame;
}

/** Position of the camera for an orbit. Always a fresh object, so nobody can change a cached pose. */
function orbitPose({ target, yaw, pitch, distance }: Orbit): RoutePose {
  const flat = distance * Math.cos(pitch);
  return {
    target: [...target],
    position: [target[0] + flat * Math.sin(yaw), target[1] + distance * Math.sin(pitch), target[2] + flat * Math.cos(yaw)],
  };
}

/**
 * The orbit that keeps every point inside the frame, looking from `yaw` and `pitch` at `anchor`. It uses the
 * nearest distance at least `minDistance` that fits, and slides the look target across the screen plane only
 * as far as the frame demands. Null if nothing fits.
 */
function fitOrbit(
  points: readonly WorldPoint[],
  anchor: WorldPoint,
  yaw: number,
  pitch: number,
  minDistance: number,
  frame: Frame,
  aspect: number,
): Orbit | null {
  const [sinYaw, cosYaw, sinPitch, cosPitch] = [Math.sin(yaw), Math.cos(yaw), Math.sin(pitch), Math.cos(pitch)];
  // Screen right, screen up and forward for a camera that looks at the anchor from this heading.
  const right: WorldPoint = [cosYaw, 0, -sinYaw];
  const up: WorldPoint = [-sinYaw * sinPitch, cosPitch, -cosYaw * sinPitch];
  const forward: WorldPoint = [-sinYaw * cosPitch, -sinPitch, -cosYaw * cosPitch];
  const along = (point: WorldPoint, axis: WorldPoint, from: WorldPoint = anchor) =>
    (point[0] - from[0]) * axis[0] + (point[1] - from[1]) * axis[1] + (point[2] - from[2]) * axis[2];
  const samples = points.map((point) => ({ x: along(point, right), y: along(point, up), depth: along(point, forward) }));
  const tanY = Math.tan((FOV * Math.PI) / 360);
  const tanX = tanY * aspect;

  // Each point constrains how far the target may slide right and up at a given distance. The constraints only
  // loosen as the camera backs off, so the fitting distance can be found by bisection.
  const slideAt = (distance: number): [number, number] | null => {
    let [loX, hiX, loY, hiY] = [-Infinity, Infinity, -Infinity, Infinity];
    for (const { x, y, depth } of samples) {
      const [halfWidth, halfHeight] = [(distance + depth) * tanX, (distance + depth) * tanY];
      loX = Math.max(loX, x - frame.right * halfWidth);
      hiX = Math.min(hiX, x - frame.left * halfWidth);
      loY = Math.max(loY, y - frame.top * halfHeight);
      hiY = Math.min(hiY, y - frame.bottom * halfHeight);
    }
    if (loX > hiX || loY > hiY) return null;
    return [Math.min(hiX, Math.max(loX, 0)), Math.min(hiY, Math.max(loY, 0))];
  };

  let low = Math.max(minDistance, NEAR_CLEARANCE - Math.min(...samples.map((sample) => sample.depth)));
  let high = low;
  if (!slideAt(low)) {
    for (let step = 0; step < 40 && !slideAt(high); step++) high *= 2;
    if (!slideAt(high)) return null;
    for (let step = 0; step < 60; step++) {
      const middle = (low + high) / 2;
      if (slideAt(middle)) high = middle;
      else low = middle;
    }
  }
  const [slideX, slideY] = slideAt(high)!;
  const target: WorldPoint = [
    anchor[0] + slideX * right[0] + slideY * up[0],
    anchor[1] + slideX * right[1] + slideY * up[1],
    anchor[2] + slideX * right[2] + slideY * up[2],
  ];
  return { target, yaw, pitch, distance: high };
}

const orbitCache = new WeakMap<HabitatLayout, Map<string, Orbit | null>>();

/** The steady view of a stop, cached for the layout, viewport and insets it was worked out for. */
function steadyOrbit(layout: HabitatLayout, size: StageViewport, stop: RouteStopId, insets: RouteInsets): Orbit | null {
  const key = [stop, size.width, size.height, insets.top, insets.right, insets.bottom, insets.left].join('|');
  let cache = orbitCache.get(layout);
  if (!cache) orbitCache.set(layout, (cache = new Map()));
  if (cache.has(key)) return cache.get(key)!;
  if (cache.size >= 64) cache.clear();

  const frame = usableFrame(size, insets);
  const aspect = size.width / size.height;
  let orbit: Orbit | null = null;
  if (frame) {
    if (stop === 'overview') {
      const base = overviewPose(layout, size)!;
      const offset = base.position.map((value, axis) => value - base.target[axis]);
      const pitch = Math.atan2(offset[1], offset[2]);
      const distance = Math.hypot(...offset);
      const clear = Object.values(insets).every((inset) => inset === 0);
      // With nothing reserved this is the stage's own overview, so the tour starts where the stage already is.
      orbit = clear
        ? { target: base.target, yaw: 0, pitch, distance }
        : fitOrbit(overviewExtents(layout), base.target, 0, pitch, distance, frame, aspect);
    } else {
      const view = AREA_VIEWS[stop];
      const points = routeAreaExtents(layout, view.area);
      const mins = [0, 1, 2].map((axis) => Math.min(...points.map((point) => point[axis])));
      const maxs = [0, 1, 2].map((axis) => Math.max(...points.map((point) => point[axis])));
      const centre: WorldPoint = [(mins[0] + maxs[0]) / 2, (mins[1] + maxs[1]) / 2, (mins[2] + maxs[2]) / 2];
      const wide = Math.min(1, Math.max(0, (aspect - PHONE_ASPECT) / (DESKTOP_ASPECT - PHONE_ASPECT)));
      const pitch = degrees(mix(view.pitch.phone, view.pitch.desktop, wide));
      orbit = fitOrbit(points, centre, degrees(view.yaw), pitch, MIN_DISTANCE, frame, aspect);
    }
  }
  cache.set(key, orbit);
  return orbit;
}

const NO_INSETS: RouteInsets = { top: 0, right: 0, bottom: 0, left: 0 };

type ScreenRect = Pick<DOMRectReadOnly, 'left' | 'right' | 'top' | 'bottom'>;

/** Reserve the nearest occupied edge; the fitter adds its normal safe margin beyond it. */
export function routeControlInsets(stage: ScreenRect, controls: readonly ScreenRect[]): RouteInsets {
  const insets = { ...NO_INSETS };
  for (const control of controls) {
    if (control.right <= stage.left || control.left >= stage.right || control.bottom <= stage.top || control.top >= stage.bottom) continue;
    const edges = {
      top: control.bottom - stage.top,
      right: stage.right - control.left,
      bottom: stage.bottom - control.top,
      left: control.right - stage.left,
    };
    const edge = (Object.keys(edges) as (keyof RouteInsets)[]).reduce((a, b) => edges[a] <= edges[b] ? a : b);
    insets[edge] = Math.max(insets[edge], edges[edge]);
  }
  return insets;
}

/** The camera pose that holds at `stop` for a stage of this size, or null when the size or insets leave no usable frame. */
export function steadyRoutePose(
  layout: HabitatLayout,
  size: StageViewport,
  stop: RouteStopId,
  insets: RouteInsets = NO_INSETS,
): RoutePose | null {
  checkInsets(insets);
  if (!usable(size)) return null;
  const orbit = steadyOrbit(layout, size, stop, insets);
  return orbit && orbitPose(orbit);
}

/**
 * The camera pose for a point on the tour: a pure function of progress, the layout, the viewport and the
 * insets. A hold returns its stop's one pose. A travel moves the orbit from one steady view to the next along
 * a smooth curve that starts and ends at rest, so scrolling back retraces it. Null when the size or insets
 * leave no usable frame. Throws for progress that is not a finite number.
 */
export function sampleRoutePose(
  layout: HabitatLayout,
  size: StageViewport,
  progress: number,
  insets: RouteInsets = NO_INSETS,
): RoutePose | null {
  checkInsets(insets);
  const location = locateProgress(progress);
  if (!usable(size)) return null;
  if (location.kind === 'hold') return steadyRoutePose(layout, size, location.stop, insets);

  const [from, to] = [steadyOrbit(layout, size, location.from, insets), steadyOrbit(layout, size, location.to, insets)];
  if (!from || !to) return null;
  const eased = smootherstep(location.local);
  return orbitPose({
    target: [mix(from.target[0], to.target[0], eased), mix(from.target[1], to.target[1], eased), mix(from.target[2], to.target[2], eased)],
    yaw: mix(from.yaw, to.yaw, eased),
    pitch: mix(from.pitch, to.pitch, eased),
    distance: mix(from.distance, to.distance, eased),
  });
}
