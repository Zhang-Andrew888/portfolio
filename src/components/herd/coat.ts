import type { z } from 'astro/zod';
import type { PATCH_PLACEMENTS, coatSchema } from '../../content/schemas';

export type Coat = z.infer<typeof coatSchema>;
export type PatchPlacement = (typeof PATCH_PLACEMENTS)[number];

/** Which part of a Piggie a patch is attached to. */
export type PatchPart = 'body' | 'head';

/** A Piggie's low-poly model, in model units: the body and head are ellipsoids of these radii. */
export const BODY_RADII: readonly [number, number, number] = [0.95, 0.62, 0.68];
export const HEAD_RADII: readonly [number, number, number] = [0.42, 0.36, 0.34];
export const HEAD_POSITION: readonly [number, number, number] = [0.85, 0.08, 0];

interface PlacementSpot {
  part: PatchPart;
  /** A direction from the centre of the part to the spot on its surface (need not be unit length). */
  direction: readonly [number, number, number];
  /** Radius of the patch in model units. */
  radius: number;
}

/** The Piggie faces +x with +y up, so its right side is +z. */
const SPOTS: Record<PatchPlacement, PlacementSpot> = {
  forehead: { part: 'head', direction: [0.35, 1, 0], radius: 0.16 },
  'left-cheek': { part: 'head', direction: [0.55, -0.1, -1], radius: 0.17 },
  'right-cheek': { part: 'head', direction: [0.55, -0.1, 1], radius: 0.17 },
  chin: { part: 'head', direction: [0.7, -0.85, 0.15], radius: 0.12 },
  back: { part: 'body', direction: [0, 1, 0], radius: 0.3 },
  rump: { part: 'body', direction: [-0.85, 0.45, 0.1], radius: 0.32 },
  'left-flank': { part: 'body', direction: [0.1, 0.1, -1], radius: 0.3 },
  'right-flank': { part: 'body', direction: [0.1, 0.1, 1], radius: 0.3 },
};

export interface PatchTransform {
  part: PatchPart;
  position: [number, number, number];
  radius: number;
}

/** How far a patch's centre sits inside the surface, so only a flat cap shows through the coat. */
const PATCH_SINK = 0.9;

/** Where a patch sits on its part (relative to that part's centre), from its named placement. */
export function patchTransform(placement: PatchPlacement): PatchTransform {
  const { part, direction, radius } = SPOTS[placement];
  const radii = part === 'head' ? HEAD_RADII : BODY_RADII;
  const length = Math.hypot(...direction);
  const position = direction.map(
    (component, axis) => (component / length) * radii[axis] * PATCH_SINK,
  ) as [number, number, number];
  return { part, position, radius };
}

export interface SurfaceMaterial {
  color: string;
  roughness: number;
}

export interface CoatMaterials {
  body: SurfaceMaterial;
  ear: SurfaceMaterial;
  eye: SurfaceMaterial;
  /** The nose and feet: a soft pink-tinted blend of the coat, never a color of its own. */
  skin: SurfaceMaterial;
  patches: Array<SurfaceMaterial & { placement: PatchPlacement }>;
}

const FUR_ROUGHNESS = 0.95;
const EYE_ROUGHNESS = 0.2;

/** Mixes two #rrggbb colors; `amount` is how much of `to` ends up in the result. */
export function mixHex(from: string, to: string, amount: number): string {
  const channel = (hex: string, index: number) => Number.parseInt(hex.slice(1 + index * 2, 3 + index * 2), 16);
  return (
    '#' +
    [0, 1, 2]
      .map((index) =>
        Math.round(channel(from, index) * (1 - amount) + channel(to, index) * amount)
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
  );
}

const SKIN_PINK = '#e8a5a0';

/** Turns a coat description into the materials a Piggie is drawn with. Pure: no three.js types. */
export function coatMaterials(coat: Coat): CoatMaterials {
  return {
    body: { color: coat.base, roughness: FUR_ROUGHNESS },
    ear: { color: coat.ear, roughness: FUR_ROUGHNESS },
    eye: { color: coat.eye, roughness: EYE_ROUGHNESS },
    skin: { color: mixHex(coat.base, SKIN_PINK, 0.6), roughness: FUR_ROUGHNESS },
    patches: coat.patches.map(({ color, placement }) => ({
      color,
      roughness: FUR_ROUGHNESS,
      placement,
    })),
  };
}
