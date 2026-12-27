import type { CageFloorSize } from '../stage/contracts';
import { createRandom } from './random';

/** Ground-plane radius enclosing a Piggie at scale 1, including its nose. */
export const PIGGIE_FOOTPRINT_RADIUS = 1.4;
export const HERD_EDGE_MARGIN = 0.1;
/** World units per second, independent of the floor size or chosen destination. */
export const WALK_SPEED = 0.18;
/** First-visit trot from the Cage Floor edges to each Piggie's resting spot. */
export const ARRIVAL_SECONDS = 1.5;
/** One 60 Hz frame of lingering walking, used as the default resize step. */
export const WALK_FRAME_SECONDS = 1 / 60;

export type PiggieActivity = 'walk' | 'munch' | 'nap' | 'idle';

export interface PiggieBehavior {
  position: readonly [x: number, y: number, z: number];
  /** Rotation around +y in radians: 0 faces +x, as on a Piggie. */
  heading: number;
  activity: PiggieActivity;
}

export interface HerdPlan {
  /** Apply to both Piggies so their entire footprints fit, even on narrow floors. */
  readonly scale: number;
  at(seconds: number): readonly [PiggieBehavior, PiggieBehavior];
}

export interface HerdFrame {
  floor: CageFloorSize;
  scale: number;
  piggies: readonly [PiggieBehavior, PiggieBehavior];
  /** Fitted scale for this Cage Floor, restored when the floor grows again. */
  fitScale?: number;
  /** Proportional targets still being approached after a resize. */
  targets?: readonly [
    readonly [x: number, y: number, z: number],
    readonly [x: number, y: number, z: number],
  ];
  /** Last planned poses in this frame's destination Cage Floor coordinates. */
  intent?: readonly [PiggieBehavior, PiggieBehavior];
}

export interface Point {
  x: number;
  z: number;
}

interface Segment {
  start: number;
  end: number;
  from: Point;
  to: Point;
  heading: number;
  activity: PiggieActivity;
}

const PAUSE_ACTIVITIES = ['munch', 'nap', 'idle'] as const;
const MIN_TRAVEL_SPACE = 0.2;

function floorRadius(floor: CageFloorSize): number {
  return Math.min(
    PIGGIE_FOOTPRINT_RADIUS,
    (floor.width - 2 * HERD_EDGE_MARGIN - 2 * MIN_TRAVEL_SPACE) / 6,
    (floor.depth - 2 * HERD_EDGE_MARGIN - MIN_TRAVEL_SPACE) / 2,
  );
}

function planPiggie(seed: number, minX: number, maxX: number, maxZ: number, edgeX: number) {
  const random = createRandom(seed);
  const choices: Exclude<PiggieActivity, 'walk'>[] = [];
  const nextActivity = () => {
    if (choices.length === 0) choices.push(...PAUSE_ACTIVITIES);
    return choices.splice(Math.floor(random() * choices.length), 1)[0];
  };
  const spot = (): Point => ({
    x: minX + random() * (maxX - minX),
    z: (2 * random() - 1) * maxZ,
  });
  const pause = (start: number, at: Point, heading: number): Segment => ({
    start,
    end: start + 3 + random() * 5,
    from: at,
    to: at,
    heading,
    activity: nextActivity(),
  });
  const restingSpot = spot();
  const maxTravel = WALK_SPEED * ARRIVAL_SECONDS;
  const innerX = edgeX < 0 ? maxX : minX;
  const room = Math.abs(innerX - edgeX);
  const travelCap = Math.min(maxTravel, room);
  const rawTravel = Math.abs(restingSpot.x - edgeX);
  const travel = travelCap === 0
    ? 0
    : Math.min(travelCap, Math.max(rawTravel, Math.min(travelCap, 1e-6)));
  const resting = {
    x: edgeX + (edgeX < 0 ? travel : -travel),
    z: restingSpot.z,
  };
  const arrivalHeading = edgeX < resting.x ? 0 : Math.PI;
  const segments: Segment[] = [
    {
      start: 0,
      end: ARRIVAL_SECONDS,
      from: { x: edgeX, z: resting.z },
      to: resting,
      heading: arrivalHeading,
      activity: 'walk',
    },
    pause(ARRIVAL_SECONDS, resting, arrivalHeading),
  ];

  return (seconds: number): PiggieBehavior => {
    // Extend only as needed; binary search also permits out-of-order sampling.
    while (segments[segments.length - 1].end <= seconds) {
      const previous = segments[segments.length - 1];
      const from = previous.to;
      let to = spot();
      if (Math.hypot(to.x - from.x, to.z - from.z) < WALK_SPEED / 2) {
        to = {
          x: from.x < (minX + maxX) / 2 ? maxX : minX,
          z: from.z < 0 ? maxZ : -maxZ,
        };
      }
      const duration = Math.hypot(to.x - from.x, to.z - from.z) / WALK_SPEED;
      const heading = Math.atan2(from.z - to.z, to.x - from.x);
      const end = previous.end + duration;
      segments.push(
        { start: previous.end, end, from, to, heading, activity: 'walk' },
        pause(end, to, heading),
      );
    }

    let low = 0;
    let high = segments.length - 1;
    while (low < high) {
      const middle = Math.floor((low + high) / 2);
      if (segments[middle].end <= seconds) low = middle + 1;
      else high = middle;
    }
    const segment = segments[low];
    const progress = (seconds - segment.start) / (segment.end - segment.start);
    return {
      position: [
        segment.from.x + (segment.to.x - segment.from.x) * progress,
        0,
        segment.from.z + (segment.to.z - segment.from.z) * progress,
      ],
      heading: segment.heading,
      activity: segment.activity,
    };
  };
}

/**
 * Plan two independent Piggies on the centered Cage Floor.
 * A diameter-wide middle buffer and an edge margin enclose their scaled footprints.
 * Sampling is repeatable regardless of call order; negative time holds the initial pose.
 * The first 1.5 seconds arrive from opposite edges at no more than WALK_SPEED; later walks use WALK_SPEED.
 * Floors must leave travel space after the margins; non-finite time is rejected.
 */
export function planHerd(seed: number, floor: CageFloorSize): HerdPlan {
  const radius = floorRadius(floor);
  if (!Number.isFinite(floor.width) || !Number.isFinite(floor.depth) || radius <= 0) {
    throw new RangeError('The Cage Floor must have finite space for both Piggies and its margins.');
  }
  const maxX = floor.width / 2 - HERD_EDGE_MARGIN - radius;
  const maxZ = floor.depth / 2 - HERD_EDGE_MARGIN - radius;
  const left = planPiggie(seed, -maxX, -2 * radius, maxZ, -maxX);
  const right = planPiggie(seed ^ 0x9e3779b9, 2 * radius, maxX, maxZ, maxX);
  return {
    scale: radius / PIGGIE_FOOTPRINT_RADIUS,
    at(seconds) {
      if (!Number.isFinite(seconds)) throw new RangeError('Herd time must be finite.');
      const time = Math.max(0, seconds);
      return [left(time), right(time)];
    },
  };
}

function finiteDimension(value: number, fallback: number): number {
  return Number.isFinite(value) ? Math.max(0, value) : fallback;
}

function clamp(value: number, min: number, max: number): number {
  if (min > max) return (min + max) / 2;
  return Math.max(min, Math.min(max, value));
}

function fittedScale(floor: CageFloorSize): number {
  if (!Number.isFinite(floor.width) || !Number.isFinite(floor.depth) || floor.width <= 0 || floor.depth <= 0) {
    return 0;
  }
  const planned = floorRadius(floor);
  if (Number.isFinite(planned) && planned > 0) return planned / PIGGIE_FOOTPRINT_RADIUS;
  const radius = Math.min(
    PIGGIE_FOOTPRINT_RADIUS,
    Math.max(0, floor.width / 4),
    Math.max(0, floor.depth / 2),
  );
  return radius / PIGGIE_FOOTPRINT_RADIUS;
}

function piggiePoint(piggie: PiggieBehavior): Point {
  return {
    x: Number.isFinite(piggie.position[0]) ? piggie.position[0] : 0,
    z: Number.isFinite(piggie.position[2]) ? piggie.position[2] : 0,
  };
}

function mapPoint(point: Point, fromFloor: CageFloorSize, toFloor: CageFloorSize): Point {
  const scaleX = fromFloor.width > 0 ? toFloor.width / fromFloor.width : 0;
  const scaleZ = fromFloor.depth > 0 ? toFloor.depth / fromFloor.depth : 0;
  return { x: point.x * scaleX, z: point.z * scaleZ };
}

function mapPiggie(
  piggie: PiggieBehavior,
  fromFloor: CageFloorSize,
  toFloor: CageFloorSize,
): PiggieBehavior {
  const point = mapPoint(piggiePoint(piggie), fromFloor, toFloor);
  return { ...piggie, position: [point.x, 0, point.z] };
}

function sideBounds(side: -1 | 1, floor: CageFloorSize, radius: number) {
  const halfWidth = floor.width / 2;
  const halfDepth = floor.depth / 2;
  return {
    minX: side < 0 ? -(halfWidth - radius) : radius,
    maxX: side < 0 ? -radius : halfWidth - radius,
    minZ: -(halfDepth - radius),
    maxZ: halfDepth - radius,
  };
}

function contain(point: Point, box: ReturnType<typeof sideBounds>): Point {
  return { x: clamp(point.x, box.minX, box.maxX), z: clamp(point.z, box.minZ, box.maxZ) };
}

/** The nearest spot to a point where the Piggie on that side fits: -1 is the left half, 1 the right. */
export function containPiggie(point: Point, side: -1 | 1, floor: CageFloorSize, scale: number): Point {
  return contain(point, sideBounds(side, floor, scale * PIGGIE_FOOTPRINT_RADIUS));
}

function containDistance(point: Point, side: -1 | 1, floor: CageFloorSize, scale: number): number {
  const inside = contain(point, sideBounds(side, floor, Math.max(0, scale * PIGGIE_FOOTPRINT_RADIUS)));
  return Math.hypot(inside.x - point.x, inside.z - point.z);
}

function scaleForStep(
  previousScale: number,
  fitted: number,
  piggies: readonly [PiggieBehavior, PiggieBehavior],
  floor: CageFloorSize,
  step: number,
): number {
  const previous = Math.max(0, previousScale);
  if (fitted <= previous) return fitted;
  const containAt = (scale: number) => Math.max(
    containDistance(piggiePoint(piggies[0]), -1, floor, scale),
    containDistance(piggiePoint(piggies[1]), 1, floor, scale),
  );
  if (containAt(fitted) <= step + 1e-12) return fitted;
  let low = Math.min(previous, fitted);
  let high = fitted;
  if (containAt(low) > step + 1e-12) return low;
  for (let i = 0; i < 40; i++) {
    const mid = (low + high) / 2;
    if (containAt(mid) <= step + 1e-12) low = mid;
    else high = mid;
  }
  return low;
}

/**
 * Maps a Herd snapshot toward the new Cage Floor.
 * `from` is the previous displayed frame. Pass this frame's planned poses in `to` coordinates to budget walking and resizing together.
 * `frameSeconds` is the elapsed frame time used for the walking budget; it defaults to 1/60.
 * Positions move proportionally, limited to one walking frame when containment allows it.
 * Unfinished remaps keep and update their targets across later resizes and planned walking.
 * When the floor changes, planned-pose differences caused by rebuilding the plan are not treated as walking.
 * Emitted activity and heading follow the remapped movement: a Piggie that changes position is walking and faces that direction.
 * Scale grows only as far as the current footprints can move within the frame budget.
 * An abrupt shrink may jump farther so both Piggies stay inside the new box. Never throws.
 */
export function resizeFloor(
  from: HerdFrame,
  to: CageFloorSize,
  planned?: readonly [PiggieBehavior, PiggieBehavior],
  frameSeconds: number = WALK_FRAME_SECONDS,
): HerdFrame {
  const floor = {
    width: finiteDimension(to.width, from.floor.width),
    depth: finiteDimension(to.depth, from.floor.depth),
  };
  const elapsed = Number.isFinite(frameSeconds) && frameSeconds >= 0 ? frameSeconds : WALK_FRAME_SECONDS;
  const step = WALK_SPEED * elapsed;
  const fitted = fittedScale(floor);
  const scale = scaleForStep(from.scale, fitted, from.piggies, floor, step);
  const floorChanged = floor.width !== from.floor.width || floor.depth !== from.floor.depth;

  const remap = (index: 0 | 1, side: -1 | 1) => {
    const displayed = from.piggies[index];
    const pose = planned?.[index] ?? displayed;
    const point = piggiePoint(displayed);
    const box = sideBounds(side, floor, scale * PIGGIE_FOOTPRINT_RADIUS);
    const contained = contain(point, box);
    const walkDelta = (): Point => {
      if (!planned || !from.intent) return { x: 0, z: 0 };
      if (!floorChanged) {
        const previous = piggiePoint(from.intent[index]);
        const next = piggiePoint(planned[index]);
        return { x: next.x - previous.x, z: next.z - previous.z };
      }
      // A rebuilt plan moves resting spots with the floor; only elapsed walking counts.
      if (planned[index].activity !== 'walk' || from.intent[index].activity !== 'walk') {
        return { x: 0, z: 0 };
      }
      return {
        x: Math.cos(planned[index].heading) * step,
        z: -Math.sin(planned[index].heading) * step,
      };
    };
    // An unfinished remap keeps its target. With a walking history, budget from where the Piggie is.
    // Otherwise head for the planned pose.
    let anchor: Point;
    if (from.targets) anchor = { x: from.targets[index][0], z: from.targets[index][2] };
    else if (floorChanged || from.intent) anchor = point;
    else anchor = piggiePoint(pose);
    if (floorChanged) anchor = mapPoint(anchor, from.floor, floor);
    const delta = walkDelta();
    const target = contain({ x: anchor.x + delta.x, z: anchor.z + delta.z }, box);
    const jumped = Math.hypot(contained.x - point.x, contained.z - point.z);
    const remaining = Math.max(0, step - jumped);
    const dx = target.x - contained.x;
    const dz = target.z - contained.z;
    const distance = Math.hypot(dx, dz);
    const progress = distance === 0 ? 0 : Math.min(1, remaining / distance);
    const nextX = contained.x + dx * progress;
    const nextZ = contained.z + dz * progress;
    const moveX = nextX - point.x;
    const moveZ = nextZ - point.z;
    const moved = Math.hypot(moveX, moveZ);
    return {
      piggie: {
        ...pose,
        position: [nextX, 0, nextZ] as const,
        activity: moved > 1e-12 ? 'walk' : pose.activity,
        heading: moved > 1e-12 ? Math.atan2(-moveZ, moveX) : pose.heading,
      },
      target: [target.x, 0, target.z] as const,
      reached: Math.hypot(target.x - nextX, target.z - nextZ) <= 1e-12,
    };
  };

  const left = remap(0, -1);
  const right = remap(1, 1);
  const pending = !left.reached || !right.reached || scale + 1e-12 < fitted;
  const intent = planned ?? (from.intent && floorChanged
    ? [mapPiggie(from.intent[0], from.floor, floor), mapPiggie(from.intent[1], from.floor, floor)] as const
    : from.intent);
  return {
    floor,
    scale,
    fitScale: fitted,
    piggies: [left.piggie, right.piggie],
    ...(pending ? { targets: [left.target, right.target] as const } : {}),
    ...(intent ? { intent } : {}),
  };
}
