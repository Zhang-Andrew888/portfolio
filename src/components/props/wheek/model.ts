import { Group, Mesh, MeshStandardMaterial } from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { palette } from '../palette';

/** Builds a little mailbox on a post, base at zero, door facing +z, flag down. */
export function createModel(): Group {
  const mailbox = new Group();
  const wood = new MeshStandardMaterial({ color: palette.wood, roughness: 0.95 });
  const body = new MeshStandardMaterial({ color: palette.cream, roughness: 0.9 });
  const lid = new MeshStandardMaterial({ color: palette.hay, roughness: 0.9 });
  const slot = new MeshStandardMaterial({ color: palette.woodDark, roughness: 1 });
  const flagPaint = new MeshStandardMaterial({ color: palette.accent, roughness: 0.85 });

  // https://threejs.org/docs/pages/RoundedBoxGeometry.html
  const post = new Mesh(new RoundedBoxGeometry(0.08, 0.42, 0.08, 1, 0.02), wood);
  post.name = 'post';
  post.position.y = 0.21;

  const box = new Group();
  box.name = 'box';
  const shell = new Mesh(new RoundedBoxGeometry(0.36, 0.22, 0.4, 1, 0.03), body);
  shell.position.y = 0.53;
  const roof = new Mesh(new RoundedBoxGeometry(0.38, 0.08, 0.42, 1, 0.03), lid);
  roof.position.y = 0.66;
  const door = new Mesh(new RoundedBoxGeometry(0.2, 0.1, 0.012, 1, 0.008), slot);
  door.position.set(0, 0.5, 0.206);
  box.add(shell, roof, door);

  const flag = new Group();
  flag.name = 'flag';
  flag.position.set(0.2, 0.56, 0.06);
  const blade = new Mesh(new RoundedBoxGeometry(0.028, 0.18, 0.05, 1, 0.01), flagPaint);
  blade.position.y = -0.09;
  flag.add(blade);

  mailbox.add(post, box, flag);
  return mailbox;
}
