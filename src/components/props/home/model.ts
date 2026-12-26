import { ExtrudeGeometry, Group, Mesh, MeshStandardMaterial, Shape } from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { palette } from '../palette';

/** Builds a softly rounded wooden Home Cage Prop, base at zero and door facing +z. */
export function createModel(): Group {
  const house = new Group();
  const wood = new MeshStandardMaterial({ color: palette.wood, roughness: 0.95 });
  const roofWood = new MeshStandardMaterial({ color: palette.hayShade, roughness: 0.95 });
  const shadow = new MeshStandardMaterial({ color: palette.woodDark, roughness: 1 });
  const body = new Group();
  body.name = 'body';
  const walls = new Mesh(new RoundedBoxGeometry(0.7, 0.538, 0.58, 1, 0.025), wood);
  walls.position.y = 0.27;
  body.add(walls);

  const gable = new Shape();
  gable.moveTo(-0.35, 0.52);
  gable.lineTo(0, 0.76);
  gable.lineTo(0.35, 0.52);
  gable.closePath();
  // https://threejs.org/docs/pages/ExtrudeGeometry.html
  const top = new Mesh(new ExtrudeGeometry(gable, { depth: 0.56, bevelEnabled: false }), wood);
  top.position.z = -0.28;
  body.add(top);

  const roof = new Group();
  roof.name = 'roof';
  for (const side of [-1, 1]) {
    // https://threejs.org/docs/pages/RoundedBoxGeometry.html
    const slope = new Mesh(new RoundedBoxGeometry(0.49, 0.065, 0.72, 1, 0.018), roofWood);
    slope.position.set(side * 0.195, 0.65, 0);
    slope.rotation.z = -side * Math.atan2(0.24, 0.35);
    roof.add(slope);
  }

  // A dark inset silhouette reads as an entrance without textures or hidden interior detail.
  const arch = new Shape();
  arch.moveTo(-0.16, 0.015);
  arch.lineTo(0.16, 0.015);
  arch.lineTo(0.16, 0.19);
  arch.absarc(0, 0.19, 0.16, 0, Math.PI, false);
  arch.closePath();
  const door = new Mesh(new ExtrudeGeometry(arch, {
    depth: 0.008, curveSegments: 8, bevelEnabled: true,
    bevelSegments: 1, bevelSize: 0.005, bevelThickness: 0.003,
  }), shadow);
  door.name = 'door';
  door.position.z = 0.291;
  house.add(body, roof, door);
  return house;
}
