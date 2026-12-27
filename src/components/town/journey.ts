import type { Vec3 } from './models/kit';

export type Stage = 'sky' | 'descent' | 'reveal' | 'library';

export interface JourneyFrame {
  camera: Vec3;
  target: Vec3;
  stage: Stage;
}

/** The camera's height at the start, among the clouds. */
export const SKY_HEIGHT = 100;

const KEYS: readonly { at: number; camera: Vec3; target: Vec3 }[] = [
  { at: 0, camera: [0, SKY_HEIGHT, 90], target: [0, SKY_HEIGHT - 0.5, 0] },
  { at: 0.1, camera: [0, SKY_HEIGHT - 1.5, 88], target: [0, SKY_HEIGHT - 3, 0] },
  { at: 0.3, camera: [0, 78, 90], target: [0, 46, 0] },
  { at: 0.52, camera: [0, 52, 76], target: [0, 1, -15] },
  { at: 0.66, camera: [-4, 43, 64], target: [-1, 1, -14] },
  { at: 0.84, camera: [7, 17, 36], target: [0, 2, -6] },
  { at: 1, camera: [2.4, 4.2, 12.8], target: [0, 1.7, -0.6] },
];

const STAGES: readonly [until: number, stage: Stage][] = [
  [0.14, 'sky'],
  [0.42, 'descent'],
  [0.9, 'reveal'],
  [Infinity, 'library'],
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

/** Where the camera is, for scroll progress from 0 (sky) to 1 (library door). */
export function journeyAt(progress: number): JourneyFrame {
  const p = Number.isFinite(progress) ? Math.min(1, Math.max(0, progress)) : 0;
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

/** The progress each stage is shown at when motion is off. */
const REST: Record<Stage, number> = { sky: 0, descent: 0.3, reveal: 0.55, library: 1 };

/** A still view of the current stage, so scrolling cuts between stages. */
export function restingAt(progress: number): JourneyFrame {
  return journeyAt(REST[journeyAt(progress).stage]);
}
