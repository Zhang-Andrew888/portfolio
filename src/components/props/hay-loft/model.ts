import { BoxGeometry, CapsuleGeometry, Group, Mesh, MeshStandardMaterial } from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { palette } from '../palette';

/** How many hay strands poke out of the top of the rack, named `strand-0` to `strand-<n - 1>`. */
export const STRAND_COUNT = 7;

const STRAND_RADIUS = 0.016;
const LADDER_LEAN = 0.25;

/** Builds the Hay Loft Cage Prop: a wooden hay rack stuffed with hay and a tiny ladder, base at zero and front facing +z. */
export function createModel(): Group {
  const prop = new Group();
  const wood = new MeshStandardMaterial({ color: palette.wood, roughness: 0.95 });
  const hay = new MeshStandardMaterial({ color: palette.hay, roughness: 1 });
  const hayShade = new MeshStandardMaterial({ color: palette.hayShade, roughness: 1 });
  // Chunky parts are softly rounded; thin slats and rungs stay plain boxes to keep the triangle count low.
  const box = (width: number, height: number, depth: number, x: number, y: number, z: number, material: MeshStandardMaterial, rounded = false) => {
    // https://threejs.org/docs/pages/RoundedBoxGeometry.html
    const geometry = rounded ? new RoundedBoxGeometry(width, height, depth, 1, 0.012) : new BoxGeometry(width, height, depth);
    const part = new Mesh(geometry, material);
    part.position.set(x, y, z);
    return part;
  };

  const rack = new Group();
  rack.name = 'rack';
  rack.add(box(0.72, 0.06, 0.42, 0, 0.03, 0, wood, true));
  for (const x of [-0.325, 0.325]) for (const z of [-0.18, 0.18]) rack.add(box(0.05, 0.46, 0.05, x, 0.29, z, wood, true));
  // Dark hay shows between the front slats, with a lighter mound packed in over the top rail.
  rack.add(box(0.62, 0.4, 0.34, 0, 0.3, 0, hayShade, true));
  rack.add(box(0.6, 0.11, 0.3, 0, 0.5, 0, hay, true));
  rack.add(box(0.62, 0.34, 0.02, 0, 0.3, -0.19, wood));
  rack.add(box(0.7, 0.04, 0.03, 0, 0.12, 0.19, wood));
  rack.add(box(0.7, 0.04, 0.03, 0, 0.47, 0.19, wood));
  for (let slat = 0; slat < 5; slat++) rack.add(box(0.04, 0.34, 0.03, -0.2 + slat * 0.1, 0.3, 0.19, wood));

  const ladder = new Group();
  ladder.name = 'ladder';
  // Raised by the tilted rail's lowest corner so its feet rest on y = 0, then leaned against the rack's right side.
  ladder.position.set(0.46, 0.0035, 0.1);
  ladder.rotation.z = LADDER_LEAN;
  for (const z of [-0.07, 0.07]) ladder.add(box(0.025, 0.44, 0.025, 0, 0.22, z, wood));
  for (const y of [0.1, 0.19, 0.28, 0.37]) ladder.add(box(0.02, 0.02, 0.17, 0, y, 0, wood));

  prop.add(rack, ladder);
  for (let index = 0; index < STRAND_COUNT; index++) {
    const length = 0.12 + (index % 3) * 0.05;
    // The strand pivots at its base inside the hay: the group sways and the mesh keeps a fixed fanned lean.
    const strand = new Group();
    strand.name = `strand-${index}`;
    strand.position.set(-0.27 + index * 0.09, 0.5, ((index * 5) % 7 - 3) * 0.03);
    // https://threejs.org/docs/pages/CapsuleGeometry.html
    const blade = new Mesh(new CapsuleGeometry(STRAND_RADIUS, length, 2, 6), hay);
    blade.position.y = length / 2 + STRAND_RADIUS;
    const lean = new Group();
    lean.rotation.z = (index - (STRAND_COUNT - 1) / 2) * 0.06;
    lean.add(blade);
    strand.add(lean);
    prop.add(strand);
  }
  return prop;
}
