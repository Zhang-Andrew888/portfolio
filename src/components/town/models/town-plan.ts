import { createRandom } from '../../../scripts/random';
import type { Vec3 } from './kit';

export const SEA_LEVEL = -1.3;

/** The hillside, one flat step per terrace from the waterfront up. `front` faces the sea. */
export const TERRACES = [
  { top: 0, half: 44, front: 5, back: -10, rows: [-7.4, -2.8, 2.2] },
  { top: 2.5, half: 39, front: -10, back: -20, rows: [-12.4, -17.2] },
  { top: 5, half: 33, front: -20, back: -31, rows: [-22.8, -28] },
  { top: 7.5, half: 25, front: -31, back: -43, rows: [-33.8, -39] },
] as const;

export const STAIRS = [-12.5, 13] as const;

/** The four places on the route, and the open ground kept around each. */
export const LOTS = {
  library: { at: [0, 0, 0] as Vec3, width: 13.6, depth: 12 },
  workstation: { at: [-21, 2.5, -14.8] as Vec3, width: 10, depth: 10 },
  restaurant: { at: [20, 0, -2.5] as Vec3, width: 11, depth: 11 },
  postOffice: { at: [7, 5, -25.5] as Vec3, width: 10, depth: 10 },
};

export interface HouseSpot {
  at: Vec3;
  turn: number;
  scale: Vec3;
  wall: string;
  roof: string;
  door: string;
}

export interface TreeSpot {
  at: Vec3;
  scale: number;
  cypress: boolean;
}

const WALLS = ['#f4a58a', '#a9d3df', '#f6d38b', '#fbefd8', '#f3bfb0', '#cfe0b8', '#f8e3bd', '#e9c1d6'];
const ROOFS = ['#ffffff', '#f3d9d0', '#ffd9b8', '#e6c3bd', '#fff0e0'];
const DOORS = ['#3f6f8f', '#4f8a5b', '#c0473a', '#8a5634', '#7b4f8c'];

/** The size of a house before scaling. */
export const HOUSE = { width: 2, depth: 1.6, height: 1.9, rise: 0.85 };

/** A point given in a house's own space, placed in the world. */
export function within(house: HouseSpot, [x, y, z]: Vec3): Vec3 {
  const [sx, sy, sz] = house.scale;
  const cos = Math.cos(house.turn);
  const sin = Math.sin(house.turn);
  return [house.at[0] + x * sx * cos + z * sz * sin, house.at[1] + y * sy, house.at[2] - x * sx * sin + z * sz * cos];
}

export const chimneyTop = (house: HouseSpot): Vec3 => within(house, [0.6, HOUSE.height + 1.05, -0.3]);

export function isOpen(x: number, z: number): boolean {
  return (
    Object.values(LOTS).some((lot) => Math.abs(x - lot.at[0]) < lot.width / 2 && Math.abs(z - lot.at[2]) < lot.depth / 2) ||
    STAIRS.some((stair) => Math.abs(x - stair) < 1.8)
  );
}

export function planTown(seed = 8): { houses: HouseSpot[]; trees: TreeSpot[] } {
  const random = createRandom(seed);
  const pick = <T,>(list: readonly T[]) => list[Math.floor(random() * list.length)];
  const houses: HouseSpot[] = [];
  const trees: TreeSpot[] = [];

  for (const terrace of TERRACES) {
    for (const row of terrace.rows) {
      for (let x = -terrace.half + 1.8 + random(); x <= terrace.half - 1.8; x += 2.9 + random() * 0.8) {
        const z = row + (random() - 0.5) * 0.7;
        if (isOpen(x, z)) continue;
        if (random() < 0.17) {
          trees.push({ at: [x, terrace.top, z], scale: 0.9 + random() * 0.7, cypress: random() < 0.4 });
          continue;
        }
        const width = 0.9 + random() * 0.35;
        houses.push({
          at: [x, terrace.top, z],
          turn: (random() - 0.5) * 0.5 + (random() < 0.22 ? Math.PI / 2 : 0),
          scale: [width, 0.8 + random() * 0.55, 0.9 + random() * 0.2],
          wall: pick(WALLS),
          roof: pick(ROOFS),
          door: pick(DOORS),
        });
      }
    }
  }
  return { houses, trees };
}
