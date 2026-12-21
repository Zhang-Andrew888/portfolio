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
}

interface Point {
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
  const resting = spot();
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
 * Plan two independent Piggies on C3's centered Cage Floor.
 * A diameter-wide middle buffer and an edge margin enclose their scaled footprints.
 * Sampling is repeatable regardless of call order; negative time holds the initial pose.
 * The first 1.5 seconds arrive from opposite edges; later walks use WALK_SPEED.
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

function fittedRadius(floor: CageFloorSize, previousScale: number): number {
  const previous = Math.max(0, previousScale * PIGGIE_FOOTPRINT_RADIUS);
  const planned = floorRadius(floor);
  if (Number.isFinite(planned) && planned > 0) return Math.min(previous, planned);
  return Math.min(
    previous,
    Math.max(0, floor.width / 4),
    Math.max(0, floor.depth / 2),
  );
}

/**
 * Maps a Herd snapshot toward the new Cage Floor.
 * Positions move proportionally, limited to one 60 Hz walking frame when containment allows it.
 * An abrupt shrink may jump farther so both Piggies stay inside the new box. Never throws.
 */
export function resizeFloor(from: HerdFrame, to: CageFloorSize): HerdFrame {
  const floor = {
    width: finiteDimension(to.width, from.floor.width),
    depth: finiteDimension(to.depth, from.floor.depth),
  };
  const radius = fittedRadius(floor, from.scale);
  const halfWidth = floor.width / 2;
  const halfDepth = floor.depth / 2;
  const step = WALK_SPEED * WALK_FRAME_SECONDS;
  const scaleX = from.floor.width > 0 ? floor.width / from.floor.width : 0;
  const scaleZ = from.floor.depth > 0 ? floor.depth / from.floor.depth : 0;

  const remap = (piggie: PiggieBehavior, side: -1 | 1): PiggieBehavior => {
    const [rawX, , rawZ] = piggie.position;
    const x = Number.isFinite(rawX) ? rawX : 0;
    const z = Number.isFinite(rawZ) ? rawZ : 0;
    const minX = side < 0 ? -(halfWidth - radius) : radius;
    const maxX = side < 0 ? -radius : halfWidth - radius;
    const minZ = -(halfDepth - radius);
    const maxZ = halfDepth - radius;
    const containedX = clamp(x, minX, maxX);
    const containedZ = clamp(z, minZ, maxZ);
    const targetX = clamp(x * scaleX, minX, maxX);
    const targetZ = clamp(z * scaleZ, minZ, maxZ);
    const containDistance = Math.hypot(containedX - x, containedZ - z);
    const remaining = Math.max(0, step - containDistance);
    const dx = targetX - containedX;
    const dz = targetZ - containedZ;
    const distance = Math.hypot(dx, dz);
    const progress = distance === 0 ? 0 : Math.min(1, remaining / distance);
    return {
      ...piggie,
      position: [containedX + dx * progress, 0, containedZ + dz * progress],
    };
  };

  return {
    floor,
    scale: radius / PIGGIE_FOOTPRINT_RADIUS,
    piggies: [remap(from.piggies[0], -1), remap(from.piggies[1], 1)],
  };
}
