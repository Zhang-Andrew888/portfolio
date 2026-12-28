import { useEffect, useMemo, type ReactNode } from 'react';
import { TorusGeometry } from 'three';
import { Glow } from '../models/Fire';
import { Ball, Box, Group, Part, Rod, extruded, tube } from '../models/kit';
import { lettering } from '../room/textures';

// One big, simple object for each role, like an icon. Each stands on y = 0, faces +z, and fits a box about 1.1 wide and 1 tall.

const BRASS = '#e6b24a';
const shackle = new TorusGeometry(0.1, 0.03, 10, 24, Math.PI);

/** A stroke of a big letter, from one point to another. */
function Stroke({ from, to, color }: { from: readonly [number, number]; to: readonly [number, number]; color: string }) {
  const [dx, dy] = [to[0] - from[0], to[1] - from[1]];
  return (
    <Box
      size={[Math.hypot(dx, dy) + 0.07, 0.08, 0.08]}
      at={[(from[0] + to[0]) / 2, (from[1] + to[1]) / 2, 0]}
      turn={[0, 0, Math.atan2(dy, dx)]}
      color={color}
      radius={0.035}
    />
  );
}

/** A window of code, with a padlock for the login work. */
function Code() {
  return (
    <>
      <Box size={[1.1, 0.84, 0.12]} at={[0, 0.46, 0]} color="#26323f" radius={0.07} />
      <Box size={[1.1, 0.17, 0.14]} at={[0, 0.8, 0]} color="#fff3dc" radius={0.06} />
      {['#e5574b', '#f2b63d', '#5fb56a'].map((color, i) => (
        <Ball key={color} r={0.035} scale={[1, 1, 0.5]} at={[-0.45 + i * 0.1, 0.8, 0.075]} color={color} />
      ))}
      <Group at={[-0.04, 0.4, 0.1]}>
        <Stroke from={[-0.22, 0.17]} to={[-0.38, 0]} color="#7fd4e8" />
        <Stroke from={[-0.38, 0]} to={[-0.22, -0.17]} color="#7fd4e8" />
        <Stroke from={[-0.07, -0.2]} to={[0.07, 0.2]} color="#ffd25e" />
        <Stroke from={[0.22, 0.17]} to={[0.38, 0]} color="#7fd4e8" />
        <Stroke from={[0.38, 0]} to={[0.22, -0.17]} color="#7fd4e8" />
      </Group>
      <Group at={[0.45, 0.13, 0.17]}>
        <Part geometry={shackle} at={[0, 0.12, 0]} color="#c3cad0" roughness={0.25} />
        <Box size={[0.3, 0.25, 0.12]} color={BRASS} roughness={0.25} radius={0.05} />
        <Ball r={0.035} scale={[1, 1, 0.4]} at={[0, 0.02, 0.06]} color="#5b3521" />
        <Box size={[0.026, 0.08, 0.02]} at={[0, -0.03, 0.06]} color="#5b3521" radius={0.01} />
      </Group>
    </>
  );
}

const leaf = (size: number) =>
  extruded(
    `leaf:${size}`,
    0.03,
    (shape) => {
      shape.moveTo(0, 0);
      shape.quadraticCurveTo(0.12 * size, 0.24 * size, 0.46 * size, 0.24 * size);
      shape.quadraticCurveTo(0.42 * size, -0.08 * size, 0, 0);
    },
    0.02,
  );
const stem = tube([[0, 0, 0], [0.02, 0.14, 0.01], [-0.01, 0.3, 0.02], [0, 0.44, 0.02]], 0.026, 20);

/** A phone with a young crop growing out of its screen. */
function Farm() {
  return (
    <>
      <Box size={[0.66, 1.02, 0.11]} at={[0, 0.51, 0]} color="#2f3a42" radius={0.09} />
      <Box size={[0.56, 0.86, 0.02]} at={[0, 0.52, 0.055]} color="#bfe6f0" roughness={0.2} radius={0.05} />
      <Ball r={0.085} scale={[1, 1, 0.3]} at={[0.15, 0.8, 0.065]} color="#ffc53d" roughness={0.3} />
      <Box size={[0.56, 0.3, 0.05]} at={[0, 0.24, 0.07]} color="#8a5a36" roughness={0.8} radius={0.04} />
      {[0.15, 0.24, 0.33].map((y) => (
        <Box key={y} size={[0.48, 0.03, 0.03]} at={[0, y, 0.095]} color="#a87045" roughness={0.8} radius={0.012} />
      ))}
      <Ball r={0.15} scale={[1.2, 0.5, 0.75]} at={[0, 0.34, 0.13]} color="#75482b" roughness={0.9} />
      <Group at={[0, 0.36, 0.15]}>
        <Part geometry={stem} color="#4f9a4a" />
        <Part geometry={leaf(1)} at={[0, 0.2, 0.02]} turn={[0, -0.2, 0.1]} color="#6cbf55" />
        <Part geometry={leaf(1)} at={[0, 0.16, 0.02]} turn={[0, Math.PI + 0.2, 0.1]} color="#58ab49" />
        <Part geometry={leaf(0.62)} at={[0, 0.42, 0.02]} turn={[0, 0, 0.5]} color="#8ad468" />
        <Part geometry={leaf(0.62)} at={[0, 0.42, 0.02]} turn={[0, Math.PI, 0.5]} color="#79c85c" />
      </Group>
    </>
  );
}

const waves = [0.2, 0.34].map((r) => new TorusGeometry(r, 0.032, 10, 24, 1.5).rotateZ(-0.75));

/** A megaphone calling out to the right. */
function Megaphone() {
  return (
    <Group at={[-0.12, 0.5, 0]} turn={[0, -0.25, 0.22]}>
      <Rod r={0.38} top={0.13} h={0.56} at={[0.13, 0, 0]} turn={[0, 0, Math.PI / 2]} sides={40} color="#e2463a" roughness={0.3} />
      <Rod r={0.41} h={0.07} at={[0.42, 0, 0]} turn={[0, 0, Math.PI / 2]} sides={40} color="#fff3dc" />
      <Rod r={0.34} h={0.02} at={[0.455, 0, 0]} turn={[0, 0, Math.PI / 2]} sides={40} color="#8f241d" />
      <Ball r={0.12} at={[0.44, 0, 0]} color={BRASS} roughness={0.25} />
      <Rod r={0.15} h={0.2} at={[-0.24, 0, 0]} turn={[0, 0, Math.PI / 2]} color="#fff3dc" />
      <Rod r={0.1} h={0.07} at={[-0.37, 0, 0]} turn={[0, 0, Math.PI / 2]} color="#2f3a42" />
      <Box size={[0.11, 0.32, 0.1]} at={[-0.18, -0.26, 0]} turn={[0, 0, -0.2]} color="#2f3a42" radius={0.04} />
      {waves.map((geometry, i) => (
        <Part key={i} geometry={geometry} at={[0.44, 0, 0.02]} color="#ffc53d" roughness={0.3} />
      ))}
    </Group>
  );
}

const stalk = tube([[0, 0, 0], [0.01, 0.06, 0], [0.04, 0.11, 0]], 0.014, 10);

/** A marked chalkboard with an apple for the teacher. */
function Chalkboard() {
  const chalk = useMemo(() => lettering(['A+'], [0.9, 0.62], '#2f6650', '#fffaf0'), []);
  useEffect(() => () => chalk.dispose(), [chalk]);
  return (
    <>
      <Box size={[1.1, 0.82, 0.1]} at={[0, 0.55, 0]} color="#b87a45" radius={0.04} />
      <mesh position={[0, 0.56, 0.053]}>
        <planeGeometry args={[0.94, 0.65]} />
        <meshStandardMaterial map={chalk} roughness={0.9} />
      </mesh>
      <Box size={[1.16, 0.06, 0.24]} at={[0, 0.12, 0.09]} color="#9c6236" radius={0.025} />
      <Rod r={0.024} h={0.2} at={[-0.28, 0.175, 0.14]} turn={[0, 0.2, Math.PI / 2]} color="#fffaf0" />
      <Rod r={0.024} h={0.14} at={[-0.05, 0.175, 0.15]} turn={[0, -0.3, Math.PI / 2]} color="#ffd25e" />
      <Group at={[0.38, 0.29, 0.15]}>
        <Ball r={0.15} scale={[1.05, 0.94, 1]} color="#dc3b32" roughness={0.22} />
        <Part geometry={stalk} at={[0, 0.12, 0]} color="#5b3521" />
        <Part geometry={leaf(0.34)} at={[0.02, 0.17, 0]} color="#6cbf55" />
      </Group>
    </>
  );
}

const heart = extruded(
  'heart',
  0.18,
  (shape) => {
    shape.moveTo(0, 0);
    shape.bezierCurveTo(-0.2, 0.2, -0.54, 0.38, -0.54, 0.68);
    shape.bezierCurveTo(-0.54, 0.98, -0.14, 1.06, 0, 0.78);
    shape.bezierCurveTo(0.14, 1.06, 0.54, 0.98, 0.54, 0.68);
    shape.bezierCurveTo(0.54, 0.38, 0.2, 0.2, 0, 0);
  },
  0.06,
);
const PULSE: readonly (readonly [number, number])[] = [
  [-0.46, 0],
  [-0.2, 0],
  [-0.1, 0.16],
  [0.03, -0.2],
  [0.14, 0.09],
  [0.2, 0],
  [0.46, 0],
];

/** A heart with its heartbeat across it, for the healthcare research. */
function Heart() {
  return (
    <>
      <Part geometry={heart} color="#e4576b" roughness={0.28} />
      <Group at={[0, 0.58, 0.17]}>
        {PULSE.slice(1).map((to, i) => (
          <Stroke key={i} from={PULSE[i]} to={to} color="#fffaf0" />
        ))}
      </Group>
      <Glow color="#ffd25e" at={[0.46, 0.58, 0.19]} scale={[0.065, 0.065, 0.065]} />
    </>
  );
}

const MODELS: Record<string, () => ReactNode> = {
  'h4i-developer': Code,
  'h4i-mavuno-lead': Farm,
  'h4i-external-relations': Megaphone,
  'teaching-assistant': Chalkboard,
  'unr-researcher': Heart,
};

export function RoleModel({ id }: { id: string }) {
  const Model = MODELS[id];
  return Model ? <Model /> : null;
}
