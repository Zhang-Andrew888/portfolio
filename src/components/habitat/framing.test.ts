import { describe, it, expect } from 'vitest';
import { PerspectiveCamera, Vector3 } from 'three';
import type { HabitatAreaId, HabitatLayout, OverviewPose, StageViewport, WorldPoint } from './contracts';
import { createOverviewFraming, FOV, MARGIN, overviewPose } from './framing';
import { getHabitatLayout } from './layout';

const layout = getHabitatLayout();

const DESKTOP_SIZES: StageViewport[] = [
  { width: 1440, height: 900 },
  { width: 1280, height: 800 },
];
const PHONE_SIZES: StageViewport[] = [
  { width: 390, height: 844 },
  { width: 375, height: 667 },
];
// What the stage region itself measures at those pages (full width, 60% of the viewport tall, within limits).
const STAGE_SIZES: StageViewport[] = [
  { width: 1440, height: 540 },
  { width: 1280, height: 480 },
  { width: 390, height: 506 },
  { width: 375, height: 400 },
  { width: 667, height: 375 },
  { width: 844, height: 390 },
];
const ALL_SIZES = [...DESKTOP_SIZES, ...PHONE_SIZES, ...STAGE_SIZES];

/** Every place a Visitor must see: the cage's floor and wall tops, every object, and each area's anchor. */
function landmarks(source: HabitatLayout): WorldPoint[] {
  const { width, depth, wallHeight, floorY } = source.cage;
  const corners = [-1, 1].flatMap((x) =>
    [-1, 1].flatMap((z) => [floorY, wallHeight].map((y): WorldPoint => [(x * width) / 2, y, (z * depth) / 2])),
  );
  return [
    ...corners,
    ...source.objects.map((object) => object.rest.position),
    ...Object.values(source.areas).map((area) => area.anchor),
  ];
}

function project(pose: OverviewPose, size: StageViewport, point: WorldPoint): Vector3 {
  const camera = new PerspectiveCamera(FOV, size.width / size.height, 0.1, 200);
  camera.position.set(...pose.position);
  camera.lookAt(...pose.target);
  camera.updateMatrixWorld();
  return new Vector3(...point).project(camera);
}

describe('overview framing', () => {
  it.each(ALL_SIZES)('keeps every landmark and the central floor inside the frame at $width x $height', (size) => {
    const pose = overviewPose(layout, size)!;
    for (const point of landmarks(layout)) {
      const { x, y, z } = project(pose, size, point);
      expect(Math.abs(x), `${point} x`).toBeLessThan(1 - MARGIN / 2);
      expect(Math.abs(y), `${point} y`).toBeLessThan(1 - MARGIN / 2);
      expect(z).toBeLessThan(1);
    }
  });

  it.each(ALL_SIZES)('keeps the areas in their own quadrants at $width x $height', (size) => {
    const pose = overviewPose(layout, size)!;
    const at = (id: HabitatAreaId) => project(pose, size, layout.areas[id].anchor);
    // Front is lower on screen and right is further right: fitting a screen never swaps quadrants.
    expect(at('home').x).toBeLessThan(at('contact').x);
    expect(at('projects').x).toBeLessThan(at('interests').x);
    expect(at('home').y).toBeLessThan(at('projects').y);
    expect(at('contact').y).toBeLessThan(at('interests').y);
  });

  it('looks at the overview target from the front without sliding sideways', () => {
    for (const size of ALL_SIZES) {
      const { position, target } = overviewPose(layout, size)!;
      expect(target).toEqual(layout.overview.target);
      expect(position[0]).toBe(target[0]);
      expect(position[2]).toBeGreaterThan(target[2]);
    }
  });

  it('frames a phone higher and wider relative to the cage than a desktop', () => {
    const [desktop, phone] = [overviewPose(layout, DESKTOP_SIZES[1])!, overviewPose(layout, PHONE_SIZES[0])!];
    const height = (pose: OverviewPose) => pose.position[1] - pose.target[1];
    const distance = (pose: OverviewPose) => Math.hypot(...pose.position.map((v, i) => v - pose.target[i]));
    expect(height(phone) / distance(phone)).toBeGreaterThan(height(desktop) / distance(desktop));
    expect(distance(phone) / layout.cage.width).toBeGreaterThan(distance(desktop) / layout.cage.width);
  });

  it.each([
    [0, 0],
    [0, 600],
    [800, 0],
    [-5, 400],
    [Number.NaN, 400],
    [400, Number.POSITIVE_INFINITY],
  ])('has no pose for an unusable size of %s x %s', (width, height) => {
    expect(overviewPose(layout, { width, height })).toBeNull();
  });
});

describe('the framing controller', () => {
  function setup() {
    const writes: OverviewPose[] = [];
    const framing = createOverviewFraming(layout, (pose) => writes.push(pose));
    return { framing, writes };
  }

  it('writes the overview pose and publishes the viewport on a resize', () => {
    const { framing, writes } = setup();
    framing.resize({ width: 1280, height: 480 });
    expect(writes).toEqual([overviewPose(layout, { width: 1280, height: 480 })]);
    expect(framing.viewport()).toEqual({ width: 1280, height: 480 });
  });

  it('frames again for a new size without changing the layout it frames', () => {
    const { framing, writes } = setup();
    framing.resize({ width: 1280, height: 480 });
    framing.resize({ width: 375, height: 400 });
    expect(writes).toHaveLength(2);
    expect(writes[1]).toEqual(overviewPose(layout, { width: 375, height: 400 }));
    expect(framing.layout).toBe(layout);
  });

  it('ignores a zero-size frame and keeps the last good viewport', () => {
    const { framing, writes } = setup();
    framing.resize({ width: 1280, height: 480 });
    framing.resize({ width: 0, height: 0 });
    expect(writes).toHaveLength(1);
    expect(framing.viewport()).toEqual({ width: 1280, height: 480 });
  });

  it('has no viewport before the first usable size', () => {
    const { framing, writes } = setup();
    framing.resize({ width: 0, height: 300 });
    expect(framing.viewport()).toBeNull();
    expect(writes).toEqual([]);
  });

  it('stops writing the camera while a consumer owns it, but keeps publishing the viewport', () => {
    const { framing, writes } = setup();
    const seen: (StageViewport | null)[] = [];
    framing.subscribe(() => seen.push(framing.viewport()));
    framing.resize({ width: 1280, height: 480 });
    const release = framing.claimCamera();
    framing.resize({ width: 375, height: 400 });
    expect(writes).toHaveLength(1);
    expect(framing.viewport()).toEqual({ width: 375, height: 400 });
    expect(seen).toEqual([
      { width: 1280, height: 480 },
      { width: 375, height: 400 },
    ]);
    release();
    framing.resize({ width: 1280, height: 480 });
    expect(writes).toHaveLength(2);
  });

  it('keeps the camera with the consumer until every claim is released', () => {
    const { framing, writes } = setup();
    const [first, second] = [framing.claimCamera(), framing.claimCamera()];
    first();
    first();
    framing.resize({ width: 1280, height: 480 });
    expect(writes).toEqual([]);
    second();
    framing.resize({ width: 1280, height: 481 });
    expect(writes).toHaveLength(1);
  });

  it('stops telling a listener that unsubscribed', () => {
    const { framing } = setup();
    let calls = 0;
    const unsubscribe = framing.subscribe(() => calls++);
    framing.resize({ width: 1280, height: 480 });
    unsubscribe();
    framing.resize({ width: 375, height: 400 });
    expect(calls).toBe(1);
  });
});
