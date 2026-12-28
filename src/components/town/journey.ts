import type { PlaceId } from './buildings';
import type { Vec3 } from './models/kit';

export type Stage = 'sky' | 'descent' | 'reveal' | 'to-workstation' | 'to-restaurant' | 'to-post-office' | 'thank-you' | PlaceId;

export interface JourneyFrame {
  camera: Vec3;
  target: Vec3;
  stage: Stage;
}

/** The camera's height at the start, among the clouds. */
export const SKY_HEIGHT = 100;

const AT_LIBRARY = { camera: [2.4, 4.2, 12.8], target: [0, 1.7, -0.6] } as const;
const AT_WORKSTATION = { camera: [-17.6, 6.6, 1.2], target: [-20.7, 4.5, -15] } as const;
const AT_RESTAURANT = { camera: [16.8, 4.6, 13.4], target: [20.1, 2.1, -2.6] } as const;
const AT_POST_OFFICE = { camera: [4.2, 11.9, -4], target: [6.8, 7.7, -27] } as const;
/** The whole town, with room above it for the thank you. */
const ABOVE_TOWN = { camera: [0, 34, 100], target: [0, 23, 0] } as const;

/** `at` is how many screens the visitor has scrolled. A repeated view is a pause. */
const KEYS: readonly { at: number; camera: Vec3; target: Vec3 }[] = [
  { at: 0, camera: [0, SKY_HEIGHT, 90], target: [0, SKY_HEIGHT - 0.5, 0] },
  { at: 0.6, camera: [0, SKY_HEIGHT - 1.5, 88], target: [0, SKY_HEIGHT - 3, 0] },
  { at: 1.8, camera: [0, 78, 90], target: [0, 46, 0] },
  { at: 3.12, camera: [0, 52, 76], target: [0, 1, -15] },
  { at: 3.96, camera: [-4, 43, 64], target: [-1, 1, -14] },
  { at: 5.04, camera: [7, 17, 36], target: [0, 2, -6] },
  { at: 6, ...AT_LIBRARY },
  { at: 6.4, ...AT_LIBRARY },
  { at: 7.5, camera: [-4, 15, 21], target: [-9, 3, -9] },
  { at: 8.5, camera: [-13, 14.5, 14], target: [-18.5, 4, -14] },
  { at: 9.6, ...AT_WORKSTATION },
  { at: 10, ...AT_WORKSTATION },
  { at: 11.2, camera: [-7, 12.5, 23], target: [-3, 2.5, -8] },
  { at: 12.3, camera: [8, 10.5, 24], target: [13, 2.5, -5] },
  { at: 13.4, ...AT_RESTAURANT },
  { at: 13.8, ...AT_RESTAURANT },
  { at: 14.9, camera: [16.5, 13.5, 13], target: [15, 5, -12] },
  { at: 16, camera: [10.5, 16.5, 2], target: [8.5, 7.5, -25] },
  { at: 17.1, ...AT_POST_OFFICE },
  { at: 17.5, ...AT_POST_OFFICE },
  { at: 18.7, camera: [3.6, 18, 18], target: [5, 8.5, -24] },
  { at: 19.9, camera: [1.6, 27, 62], target: [2, 15.5, -11] },
  { at: 21.1, ...ABOVE_TOWN },
  { at: 21.5, ...ABOVE_TOWN },
];

/** The whole journey, in screens of scrolling. */
export const LENGTH = KEYS[KEYS.length - 1].at;

const STAGES: readonly [until: number, stage: Stage][] = [
  [0.84, 'sky'],
  [2.52, 'descent'],
  [5.4, 'reveal'],
  [6.75, 'library'],
  [9.1, 'to-workstation'],
  [10.35, 'workstation'],
  [12.9, 'to-restaurant'],
  [14.15, 'restaurant'],
  [16.6, 'to-post-office'],
  [17.9, 'post-office'],
  [Infinity, 'thank-you'],
];

/** Slope at each key, flattened where the direction changes so the curve never overshoots. */
function slopes(values: number[]): number[] {
  const rise = values.slice(1).map((v, i) => (v - values[i]) / (KEYS[i + 1].at - KEYS[i].at));
  return values.map((_, i) => {
    const before = rise[i - 1];
    const after = rise[i];
    if (before === undefined || after === undefined || before * after <= 0) return 0;
    return (2 * before * after) / (before + after);
  });
}

function track(pick: (key: (typeof KEYS)[number]) => number) {
  const values = KEYS.map(pick);
  const m = slopes(values);
  return (i: number, t: number) => {
    const span = KEYS[i + 1].at - KEYS[i].at;
    const t2 = t * t;
    const t3 = t2 * t;
    return (
      (2 * t3 - 3 * t2 + 1) * values[i] +
      (t3 - 2 * t2 + t) * span * m[i] +
      (-2 * t3 + 3 * t2) * values[i + 1] +
      (t3 - t2) * span * m[i + 1]
    );
  };
}

const CAMERA = [0, 1, 2].map((axis) => track((key) => key.camera[axis]));
const TARGET = [0, 1, 2].map((axis) => track((key) => key.target[axis]));

/** Where the camera is, for scroll progress from 0 (sky) to 1 (the thank you). */
export function journeyAt(progress: number): JourneyFrame {
  const p = Number.isFinite(progress) ? Math.min(1, Math.max(0, progress)) * LENGTH : 0;
  const i = Math.max(0, KEYS.findIndex((key) => key.at >= p) - 1);
  const t = (p - KEYS[i].at) / (KEYS[i + 1].at - KEYS[i].at);
  const [x, y, z] = CAMERA.map((axis) => axis(i, t));
  const [tx, ty, tz] = TARGET.map((axis) => axis(i, t));
  return {
    camera: [x, y, z],
    target: [tx, ty, tz],
    stage: STAGES.find(([until]) => p < until)![1],
  };
}

/** The progress each stage is best seen at, and shown at when motion is off. */
export const REST: Record<Stage, number> = {
  sky: 0,
  descent: 1.8 / LENGTH,
  reveal: 3.3 / LENGTH,
  library: 6.2 / LENGTH,
  'to-workstation': 8 / LENGTH,
  workstation: 9.8 / LENGTH,
  'to-restaurant': 11.7 / LENGTH,
  restaurant: 13.6 / LENGTH,
  'to-post-office': 15.5 / LENGTH,
  'post-office': 17.3 / LENGTH,
  'thank-you': 1,
};

/** How many times further away the camera stands on a narrow screen, so the same things stay in view. */
export const backAway = (aspect: number) => (aspect < 1.4 ? 1 + (1.4 / aspect - 1) * 0.6 : 1);

/** The progress shown when motion is off, so scrolling cuts between still views. */
export const restingProgress = (progress: number) => REST[journeyAt(progress).stage];

export const restingAt = (progress: number): JourneyFrame => journeyAt(restingProgress(progress));
