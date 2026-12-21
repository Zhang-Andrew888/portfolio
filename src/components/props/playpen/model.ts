import { BackSide, CylinderGeometry, Group, Mesh, MeshStandardMaterial, SphereGeometry, TorusGeometry } from 'three';
import { palette } from '../palette';

const TUNNEL_RADIUS = 0.15;
const TUNNEL_LENGTH = 0.36;
const TUNNEL_X = -0.16;
const TUNNEL_Z = -0.18;
export const BALL_RADIUS = 0.075;
const WEAVE_TUBE = 0.01;
export const BALL_ROLL_RADIUS = BALL_RADIUS + WEAVE_TUBE;
const BALL_X = 0.16;
const BALL_Z = 0.26;

/** Builds a Playpen Cage Prop: a short fabric tunnel on its side and a woven ball, front facing +z. */
export function createModel(): Group {
  const playpen = new Group();
  const fabric = new MeshStandardMaterial({ color: palette.fabric, roughness: 0.92 });
  // https://threejs.org/docs/pages/Material.html
  const lining = new MeshStandardMaterial({ color: palette.bedding, roughness: 1, side: BackSide });
  const rim = new MeshStandardMaterial({ color: palette.hay, roughness: 0.88 });
  const weave = new MeshStandardMaterial({ color: palette.hay, roughness: 0.86 });
  const weaveShade = new MeshStandardMaterial({ color: palette.hayShade, roughness: 0.9 });

  const tunnel = new Group();
  tunnel.name = 'tunnel';
  // https://threejs.org/docs/pages/CylinderGeometry.html
  const shell = new Mesh(new CylinderGeometry(TUNNEL_RADIUS, TUNNEL_RADIUS, TUNNEL_LENGTH, 16, 1, true), fabric);
  shell.rotation.x = Math.PI / 2;
  const inner = new Mesh(new CylinderGeometry(TUNNEL_RADIUS - 0.018, TUNNEL_RADIUS - 0.018, TUNNEL_LENGTH - 0.01, 16, 1, true), lining);
  inner.rotation.x = Math.PI / 2;
  tunnel.add(shell, inner);
  for (const end of [-1, 1]) {
    // https://threejs.org/docs/pages/TorusGeometry.html
    const mouth = new Mesh(new TorusGeometry(TUNNEL_RADIUS - 0.008, 0.016, 8, 16), rim);
    mouth.position.z = end * (TUNNEL_LENGTH / 2);
    tunnel.add(mouth);
  }
  tunnel.position.set(TUNNEL_X, TUNNEL_RADIUS + 0.009, TUNNEL_Z);

  const ball = new Group();
  ball.name = 'ball';
  // https://threejs.org/docs/pages/SphereGeometry.html
  ball.add(new Mesh(new SphereGeometry(BALL_RADIUS, 12, 8), weave));
  const bandA = new Mesh(new TorusGeometry(BALL_RADIUS, WEAVE_TUBE, 6, 16), weaveShade);
  const bandB = new Mesh(new TorusGeometry(BALL_RADIUS, WEAVE_TUBE, 6, 16), weaveShade);
  bandB.rotation.y = Math.PI / 2;
  ball.add(bandA, bandB);
  ball.position.set(BALL_X, BALL_ROLL_RADIUS + 0.0002, BALL_Z);

  playpen.add(tunnel, ball);
  return playpen;
}
