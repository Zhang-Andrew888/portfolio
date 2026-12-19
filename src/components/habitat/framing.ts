import type { HabitatLayout, OverviewPose, StageFraming, StageViewport, WorldPoint } from './contracts';

/** Vertical field of view, in degrees. The scene's camera uses the same value. */
export const FOV = 40;
/** Share of the frame, edge to edge, kept clear around the cage. */
export const MARGIN = 0.12;

// Pitch above the floor: a low desktop view, and a steeper one for a tall frame so the whole floor keeps its context.
const DESKTOP_PITCH = 47;
const PHONE_PITCH = 65;
// Frames at or below this aspect (width / height) use the phone pitch; at or above the upper value, the desktop pitch.
const PHONE_ASPECT = 1;
const DESKTOP_ASPECT = 2;
// Headroom above the tallest hung object for anything standing in the cage.
const HEADROOM = 0.5;

const usable = (size: StageViewport) =>
  Number.isFinite(size.width) && Number.isFinite(size.height) && size.width > 0 && size.height > 0;

/** The points the overview must keep in frame: the cage's floor corners and the top of everything in it. */
function framedPoints(layout: HabitatLayout): WorldPoint[] {
  const { width, depth, wallHeight, floorY } = layout.cage;
  const top = Math.max(wallHeight, ...layout.objects.map((object) => object.rest.position[1])) + HEADROOM;
  return [-1, 1].flatMap((x) =>
    [-1, 1].flatMap((z) => [floorY, top].map((y): WorldPoint => [(x * width) / 2, y, (z * depth) / 2])),
  );
}

/**
 * The default camera pose for a frame of this size, or null when the size is unusable (zero, negative
 * or not finite). The cage is never stretched: only the pitch and distance change, so the quadrants stay put.
 */
export function overviewPose(layout: HabitatLayout, size: StageViewport): OverviewPose | null {
  if (!usable(size)) return null;
  const aspect = size.width / size.height;
  const wide = Math.min(1, Math.max(0, (aspect - PHONE_ASPECT) / (DESKTOP_ASPECT - PHONE_ASPECT)));
  const pitch = ((PHONE_PITCH + (DESKTOP_PITCH - PHONE_PITCH) * wide) * Math.PI) / 180;
  const [sin, cos] = [Math.sin(pitch), Math.cos(pitch)];
  const tanY = Math.tan((FOV * Math.PI) / 360);
  const tanX = tanY * aspect;
  const keep = 1 - MARGIN;
  const target = layout.overview.target;

  // Looking from the front, a point's offset from the target splits into screen right, screen up and depth.
  // It stays inside the margin once the camera is at least `distance` back from the target.
  let distance = 1;
  for (const point of framedPoints(layout)) {
    const [x, y, z] = [point[0] - target[0], point[1] - target[1], point[2] - target[2]];
    const [up, depth] = [cos * y - sin * z, -sin * y - cos * z];
    distance = Math.max(distance, Math.abs(x) / (keep * tanX) - depth, Math.abs(up) / (keep * tanY) - depth);
  }
  return { target, position: [target[0], target[1] + distance * sin, target[2] + distance * cos] };
}

/** Keeps the overview framing current as the stage's size changes. `apply` writes the camera. */
export function createOverviewFraming(
  layout: HabitatLayout,
  apply: (pose: OverviewPose) => void,
): StageFraming & { resize(size: StageViewport): void } {
  let viewport: StageViewport | null = null;
  let claims = 0;
  const listeners = new Set<() => void>();

  return {
    layout,
    viewport: () => viewport,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    claimCamera() {
      claims++;
      let released = false;
      return () => {
        if (!released) claims--;
        released = true;
      };
    },
    resize(size) {
      const pose = overviewPose(layout, size);
      if (!pose) return;
      viewport = { width: size.width, height: size.height };
      if (claims === 0) apply(pose);
      listeners.forEach((listener) => listener());
    },
  };
}
