import type { Vec3 } from './models/kit';

export const BUILDINGS = ['Library', 'Train station', 'Workstation', 'Restaurant', 'Post office'] as const;

/** A building the visitor can go into. */
export interface Place {
  name: string;
  /** The doorway in the town, on the front of the door. */
  door: { at: Vec3; width: number; height: number };
  /** The view from just outside the door, on the way in. */
  threshold: { camera: Vec3; target: Vec3 };
}

export const PLACES = {
  library: {
    name: 'library',
    door: { at: [0.1, 0.23, -0.57], width: 0.74, height: 1.32 },
    threshold: { camera: [0.1, 1, 1.6], target: [0.1, 0.9, -0.57] },
  },
  'train-station': {
    name: 'train station',
    door: { at: [-5.5, 2.57, -11.24], width: 1.62, height: 2.3 },
    threshold: { camera: [-5.5, 4.1, -8.4], target: [-5.5, 3.7, -11.24] },
  },
  workstation: {
    name: 'workstation',
    door: { at: [-19.02, 5.05, -25.32], width: 1.12, height: 1.84 },
    threshold: { camera: [-19.02, 6.1, -22.3], target: [-19.02, 6, -25.32] },
  },
  restaurant: {
    name: 'restaurant',
    door: { at: [18.14, 0.1, -2.32], width: 1.12, height: 1.84 },
    threshold: { camera: [18.14, 1.15, 0.7], target: [18.14, 1.05, -2.32] },
  },
  'post-office': {
    name: 'post office',
    door: { at: [6.34, 5.1, -25.32], width: 1.12, height: 1.84 },
    threshold: { camera: [6.34, 6.15, -22.3], target: [6.34, 6.05, -25.32] },
  },
} satisfies Record<string, Place>;

export type PlaceId = keyof typeof PLACES;
export const PLACE_IDS = Object.keys(PLACES) as PlaceId[];
