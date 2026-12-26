import { PROP_UNIT_BOX, type PropFraming } from './contracts';

/** Width over height of the two Prop Slot sizes: the 20rem square, and the 16rem by 10rem phone slot. */
export const SLOT_ASPECTS = { desktop: 1, phone: 1.6 } as const;

/** Vertical field of view, in degrees, of every Cage Prop camera. */
export const PROP_FOV = 30;

/** Fraction of the view's half-extent kept free around the box on each side. */
const MARGIN = 0.04;

const DEFAULT_ELEVATION = 0.35;

export const DEFAULT_FRAMING: PropFraming = {
  distance: 3.6,
  elevation: DEFAULT_ELEVATION,
  lookAt: [0, 0.5, 0],
};

/**
 * True when all eight corners of `PROP_UNIT_BOX` project inside a view of the given
 * aspect (width over height) and vertical `fov` (degrees), with a 4% margin.
 * The camera sits `distance` from `lookAt`, raised by `elevation`, on the +z side.
 */
export function fitsSlot(framing: PropFraming, aspect: number, fov: number): boolean {
  const { distance, elevation, lookAt } = framing;
  const sin = Math.sin(elevation);
  const cos = Math.cos(elevation);
  const camera = [lookAt[0], lookAt[1] + distance * sin, lookAt[2] + distance * cos] as const;
  const forward = [0, -sin, -cos] as const;
  const up = [0, cos, -sin] as const;
  const halfHeight = Math.tan((fov * Math.PI) / 360);
  const halfWidth = halfHeight * aspect;
  const limit = 1 - MARGIN;

  const { min, max } = PROP_UNIT_BOX;
  for (const x of [min[0], max[0]]) {
    for (const y of [min[1], max[1]]) {
      for (const z of [min[2], max[2]]) {
        const dx = x - camera[0];
        const dy = y - camera[1];
        const dz = z - camera[2];
        const depth = dy * forward[1] + dz * forward[2];
        if (depth <= 0) return false;
        const ndcX = dx / (depth * halfWidth);
        const ndcY = (dy * up[1] + dz * up[2]) / (depth * halfHeight);
        if (Math.abs(ndcX) > limit || Math.abs(ndcY) > limit) return false;
      }
    }
  }
  return true;
}
