import type { ComponentType } from 'react';
import { ConeGeometry, SphereGeometry } from 'three';
import { Fire, Glow } from '../models/Fire';
import { Ball, Box, Group, Part, Rod, Scatter, extruded, roundedBox, sphere, tube, type Placement, type Vec3 } from '../models/kit';
import { TRIM, WOOD } from '../models/parts';

// Each model stands on y = 0, faces +z, and fits a box about 1.3 wide and 1.2 tall.

const dome = new SphereGeometry(1, 32, 14, 0, Math.PI * 2, 0, Math.PI / 2);

const pineTier = new ConeGeometry(1, 1, 14);

const pines: Placement[] = (
  [
    [-0.5, 0.2, 0.05, 1],
    [-0.36, 0.36, -0.12, 1.1],
    [-0.44, 0.13, 0.3, 0.75],
    [-0.2, 0.42, -0.28, 1],
    [0.36, 0.36, -0.14, 1],
    [0.52, 0.17, 0.02, 0.9],
    [0.46, 0.13, 0.27, 0.7],
  ] as const
).flatMap(([x, y, z, size], i) =>
  [0, 1, 2].map((tier) => ({
    at: [x, y + (0.08 + tier * 0.1) * size, z] as const,
    scale: [(0.15 - tier * 0.035) * size, 0.2 * size, (0.15 - tier * 0.035) * size] as const,
    color: ['#3f7d55', '#4c9160', '#357049'][(i + tier) % 3],
  })),
);

/** A fire engine, facing +x. */
function FireEngine({ at, turn, scale }: { at: Vec3; turn: Vec3; scale: number }) {
  return (
    <Group at={at} turn={turn} scale={scale}>
      <Box size={[0.36, 0.2, 0.22]} at={[-0.08, 0.17, 0]} color="#d3382f" radius={0.03} />
      <Box size={[0.18, 0.27, 0.22]} at={[0.18, 0.205, 0]} color="#d3382f" radius={0.04} />
      <Box size={[0.03, 0.11, 0.17]} at={[0.265, 0.26, 0]} color="#bfe6f5" roughness={0.12} />
      <Box size={[0.1, 0.1, 0.225]} at={[0.19, 0.26, 0]} color="#bfe6f5" roughness={0.12} />
      <Box size={[0.54, 0.035, 0.23]} at={[0, 0.13, 0]} color="#fff3dc" />
      <Box size={[0.42, 0.03, 0.09]} at={[-0.1, 0.31, 0]} turn={[0, 0, 0.1]} color="#e9e4d6" />
      <Glow color="#6fc7ff" at={[0.18, 0.36, 0]} scale={[0.035, 0.03, 0.05]} />
      {[-0.17, 0.17].flatMap((x) =>
        [-0.11, 0.11].map((z) => (
          <Rod key={`${x}${z}`} r={0.07} h={0.05} at={[x, 0.07, z]} turn={[Math.PI / 2, 0, 0]} color="#2d333b" />
        )),
      )}
    </Group>
  );
}

function Ember() {
  return (
    <group>
      <Rod r={0.68} top={0.66} h={0.08} sides={48} at={[0, 0.04, 0]} color={WOOD} />
      <Rod r={0.63} h={0.03} sides={48} at={[0, 0.09, 0]} color="#8fc46a" />
      <Part geometry={dome} scale={[0.56, 0.46, 0.44]} at={[0, 0.09, -0.08]} color="#7fb85c" />
      <Scatter geometry={pineTier} items={pines} />
      {/* Scorched ground under the fire. */}
      <Ball r={0.22} scale={[1, 0.25, 1]} at={[0.05, 0.53, -0.04]} color="#5b4638" />
      <Fire at={[0.05, 0.54, -0.04]} scale={1.05} />
      <Fire at={[0.27, 0.43, 0.02]} scale={0.5} phase={2} />
      <FireEngine at={[-0.08, 0.13, 0.42]} turn={[0, 0.12, 0]} scale={0.95} />
    </group>
  );
}

const seeds: Placement[] = Array.from({ length: 26 }, (_, i) => {
  // Evenly spread over the top of the bun.
  const height = 1 - (i + 0.5) * 0.026;
  const around = i * 2.4;
  const out = Math.sqrt(1 - height * height);
  return {
    at: [Math.cos(around) * out * 0.52, 0.52 + height * 0.36, Math.sin(around) * out * 0.52],
    scale: [0.022, 0.014, 0.034],
    turn: [0, -around, 0],
    color: '#fff0c4',
  };
});

const frill: Placement[] = Array.from({ length: 22 }, (_, i) => {
  const a = (i / 22) * Math.PI * 2;
  return {
    at: [Math.cos(a) * 0.52, 0.4 - (i % 2) * 0.035, Math.sin(a) * 0.52],
    scale: [0.1, 0.035, 0.1],
    color: i % 2 ? '#7cc24e' : '#93d463',
  };
});

const shield = (size: number) =>
  extruded(`shield:${size}`, 0.05, (shape) => {
    shape.moveTo(0, 0.3 * size);
    shape.quadraticCurveTo(0.14 * size, 0.22 * size, 0.26 * size, 0.22 * size);
    shape.quadraticCurveTo(0.28 * size, -0.12 * size, 0, -0.32 * size);
    shape.quadraticCurveTo(-0.28 * size, -0.12 * size, -0.26 * size, 0.22 * size);
    shape.quadraticCurveTo(-0.14 * size, 0.22 * size, 0, 0.3 * size);
  });

function Burger() {
  return (
    <group>
      <Rod r={0.66} top={0.68} h={0.05} sides={48} at={[0, 0.025, 0]} color="#fffaf0" />
      <Rod r={0.5} top={0.54} h={0.16} sides={40} at={[0, 0.13, 0]} color="#dc9440" roughness={0.3} />
      <Ball r={0.55} scale={[1, 0.2, 1]} at={[0, 0.27, 0]} color="#7a432a" roughness={0.35} />
      <Box size={[0.8, 0.03, 0.8]} at={[0, 0.365, 0]} turn={[0, 0.6, 0]} color="#ffc53d" roughness={0.25} />
      <Box size={[0.17, 0.15, 0.03]} at={[0.23, 0.31, 0.51]} turn={[0, 0.42, 0]} color="#ffc53d" roughness={0.25} />
      <Scatter geometry={sphere()} items={frill} />
      <Rod r={0.52} h={0.055} sides={40} at={[0, 0.45, 0]} color="#dc4433" roughness={0.25} />
      <Part geometry={dome} scale={[0.56, 0.38, 0.56]} at={[0, 0.49, 0]} color="#e49a43" roughness={0.22} />
      <Scatter geometry={sphere()} items={seeds} />
      {/* The guardrail: a shield with a tick, to one side so the burger stays in view. */}
      <Group at={[0.42, 0.36, 0.52]} turn={[-0.08, 0.2, 0]}>
        <Part geometry={shield(1.12)} color="#fff3dc" />
        <Part geometry={shield(0.92)} at={[0, 0, 0.035]} color="#2f7fc0" roughness={0.2} />
        <Box size={[0.06, 0.15, 0.04]} at={[-0.055, -0.03, 0.1]} turn={[0, 0, 0.75]} color="#fffaf0" />
        <Box size={[0.06, 0.26, 0.04]} at={[0.05, 0.02, 0.1]} turn={[0, 0, -0.6]} color="#fffaf0" />
      </Group>
    </group>
  );
}

const vessels = [
  tube([[-0.3, -0.42, 0], [-0.22, -0.2, 0], [-0.04, -0.02, 0], [0.02, 0.18, 0], [0.18, 0.42, 0]], 0.062),
  tube([[-0.04, -0.02, 0], [-0.14, 0.12, 0], [-0.32, 0.22, 0], [-0.4, 0.42, 0]], 0.045),
  tube([[0.01, 0.12, 0], [0.18, 0.12, 0], [0.32, 0.22, 0], [0.48, 0.2, 0]], 0.036),
  tube([[-0.22, -0.2, 0], [0.02, -0.26, 0], [0.24, -0.2, 0], [0.46, -0.3, 0]], 0.036),
];
const wire = tube([[-0.42, -0.72, 0.14], [-0.35, -0.56, 0.12], [-0.3, -0.42, 0.075], [-0.22, -0.2, 0.075], [-0.04, -0.02, 0.075], [0.02, 0.18, 0.075], [0.09, 0.29, 0.075]], 0.017);

function Xray() {
  return (
    <group>
      <Box size={[0.95, 0.09, 0.5]} at={[0, 0.045, 0]} color="#38505a" />
      {[-0.36, 0.36].map((x) => (
        <Box key={x} size={[0.09, 0.3, 0.12]} at={[x, 0.16, -0.05]} color="#38505a" />
      ))}
      <Group at={[0, 0.7, -0.02]} turn={[-0.12, 0, 0]}>
        <Box size={[1.26, 1.02, 0.14]} at={[0, 0, -0.04]} color="#f4f0e4" radius={0.06} />
        <mesh position={[0, 0, 0.035]}>
          <planeGeometry args={[1.1, 0.88]} />
          <meshBasicMaterial color="#c4ecf5" />
        </mesh>
        {vessels.map((geometry, i) => (
          <Part key={i} geometry={geometry} scale={[1, 0.98, 0.5]} at={[0, 0, 0.05]} color="#47799a" roughness={0.25} />
        ))}
        <mesh geometry={wire}>
          <meshStandardMaterial color="#ffc22e" emissive="#e08a00" emissiveIntensity={0.55} roughness={0.2} />
        </mesh>
        <Glow color="#ff5a3c" at={[0.09, 0.29, 0.08]} scale={[0.034, 0.034, 0.034]} />
      </Group>
      <Rod r={0.085} h={0.06} at={[-0.42, 0.12, 0.2]} color="#e0a93b" roughness={0.2} />
    </group>
  );
}

function Crate({ width, height, depth, color = '#c48a55' }: { width: number; height: number; depth: number; color?: string }) {
  const slat = height / 3;
  return (
    <group>
      <Box size={[width - 0.06, 0.05, depth - 0.06]} at={[0, 0.03, 0]} color={WOOD} />
      {[0, 1, 2].flatMap((i) =>
        [-1, 1].map((side) => (
          <group key={`${i}${side}`}>
            <Box size={[width, slat * 0.82, 0.05]} at={[0, slat * (i + 0.5), (side * depth) / 2]} color={color} radius={0.02} />
            <Box size={[0.05, slat * 0.82, depth]} at={[(side * width) / 2, slat * (i + 0.5), 0]} color={color} radius={0.02} />
          </group>
        )),
      )}
      {[-1, 1].flatMap((x) =>
        [-1, 1].map((z) => (
          <Box key={`${x}${z}`} size={[0.09, height + 0.03, 0.09]} at={[(x * width) / 2, height / 2, (z * depth) / 2]} color={WOOD} radius={0.02} />
        )),
      )}
    </group>
  );
}

function Farm() {
  return (
    <group>
      <Crate width={1.2} height={0.46} depth={0.72} />
      <Box size={[1.1, 0.08, 0.62]} at={[0, 0.4, 0]} color="#6b4630" />
      {[-0.42, -0.24].map((x) => (
        <Group key={x} at={[x, 0.42, 0.14]} turn={[0.15, 0, x * 0.3 + 0.1]}>
          <Rod r={0.05} top={0.09} h={0.26} at={[0, 0.06, 0]} color="#ef8332" />
          {[-0.4, 0, 0.4].map((lean) => (
            <Ball key={lean} r={0.12} scale={[0.35, 1.15, 0.35]} at={[lean * 0.16, 0.29, 0]} turn={[0, 0, -lean]} color="#5fae4e" />
          ))}
        </Group>
      ))}
      <Group at={[0.02, 0.5, 0]}>
        <Ball r={0.2} color="#8fd06a" />
        {[0, 1, 2, 3, 4].map((i) => (
          <Ball
            key={i}
            r={0.17}
            scale={[0.9, 0.9, 0.45]}
            at={[Math.sin(i * 1.26) * 0.15, 0.02, Math.cos(i * 1.26) * 0.15]}
            turn={[0, i * 1.26, 0]}
            color={i % 2 ? '#5fae4e' : '#74c25a'}
          />
        ))}
      </Group>
      {[[0.3, 0.5, 0.16], [0.46, 0.49, 0.02], [0.32, 0.5, -0.1]].map(([x, y, z]) => (
        <Group key={x} at={[x, y, z]}>
          <Ball r={0.115} scale={[1, 0.9, 1]} color="#dc4433" roughness={0.2} />
          <Ball r={0.045} scale={[1.2, 0.4, 1.2]} at={[0, 0.1, 0]} color="#4f8a45" />
        </Group>
      ))}
      <Group at={[-0.32, 0.45, -0.18]}>
        <Rod r={0.02} h={0.5} at={[0, 0.2, 0]} color="#5f9a45" />
        {[-1, 1].map((side) => (
          <Ball key={side} r={0.15} scale={[1, 0.3, 0.55]} at={[side * 0.13, 0.46, 0]} turn={[0, 0, side * 0.5]} color="#7cc25a" />
        ))}
      </Group>
      {/* The app. */}
      <Group at={[0.3, 0.3, 0.5]} turn={[-0.22, -0.1, 0]}>
        <Box size={[0.34, 0.6, 0.05]} color="#2d333b" radius={0.05} />
        <mesh position={[0, 0, 0.028]}>
          <planeGeometry args={[0.28, 0.5]} />
          <meshBasicMaterial color="#eafbe0" />
        </mesh>
        <Box size={[0.28, 0.12, 0.02]} at={[0, 0.19, 0.028]} color="#4f9a45" radius={0.01} />
        {[0.05, -0.06, -0.17].map((y) => (
          <Box key={y} size={[0.22, 0.07, 0.02]} at={[0, y, 0.028]} color="#f0b93f" radius={0.01} />
        ))}
      </Group>
    </group>
  );
}

const handle = tube([[-0.56, 0.42, 0], [-0.5, 0.85, 0], [0, 1.12, 0], [0.5, 0.85, 0], [0.56, 0.42, 0]], 0.04);

function Groceries() {
  return (
    <group>
      <Rod r={0.46} top={0.6} h={0.44} sides={32} at={[0, 0.22, 0]} color="#c48a55" />
      {[0.08, 0.2, 0.32].map((y) => (
        <Rod key={y} r={0.49 + y * 0.32} h={0.05} sides={32} at={[0, y, 0]} color="#a96d3c" />
      ))}
      <Rod r={0.64} h={0.08} sides={32} at={[0, 0.44, 0]} color={WOOD} />
      <Part geometry={handle} color={WOOD} />
      {/* Milk. */}
      <Group at={[-0.27, 0.62, -0.08]} turn={[0, 0.25, 0.08]}>
        <Box size={[0.24, 0.42, 0.24]} color="#fffaf0" radius={0.02} />
        <Box size={[0.245, 0.13, 0.245]} at={[0, -0.01, 0]} color="#4a9ad4" radius={0.02} />
        <Rod r={0.17} top={0.02} h={0.13} sides={4} at={[0, 0.27, 0]} turn={[0, Math.PI / 4, 0]} color="#fffaf0" />
      </Group>
      {/* Bread. */}
      {[0.12, 0.28].map((x) => (
        <Ball key={x} r={0.36} scale={[0.27, 1, 0.27]} at={[x, 0.75, -0.16]} turn={[0.1, 0, -x]} color="#e2a052" />
      ))}
      <Ball r={0.15} at={[-0.12, 0.54, 0.3]} color="#dc4433" roughness={0.2} />
      <Ball r={0.14} at={[0.14, 0.53, 0.34]} color="#8fc94e" roughness={0.2} />
      <Ball r={0.15} at={[0.38, 0.54, 0.14]} color="#f5a02f" roughness={0.35} />
      <Ball r={0.13} at={[0.02, 0.62, 0.14]} color="#f7c93c" roughness={0.3} />
    </group>
  );
}

const CARDS = ['#e2574c', '#f0a93b', '#4fae6d', '#3d8fd1', '#8a5bb0'];

function Cards() {
  return (
    <group>
      <Box size={[0.9, 0.12, 0.42]} at={[0, 0.06, 0]} color={WOOD} />
      {CARDS.map((color, i) => {
        const lean = (2 - i) * 0.34;
        return (
          <Group key={color} at={[0, 0.02, 0.14 - i * 0.065]} turn={[-0.06, 0, lean]}>
            <Group at={[0, 0.72, 0]}>
              <Box size={[0.48, 0.72, 0.04]} color="#fffaf0" radius={0.02} />
              <Box size={[0.42, 0.66, 0.02]} at={[0, 0, 0.018]} color={color} radius={0.01} />
              <Rod r={0.13} h={0.02} at={[0, 0.08, 0.026]} turn={[Math.PI / 2, 0, 0]} color="#fffaf0" />
              <Ball r={0.07} scale={[1, 1, 0.4]} at={[0, 0.08, 0.04]} color={color} />
              {[-0.14, -0.21].map((y) => (
                <Box key={y} size={[0.28 + (y + 0.14) * 1.2, 0.035, 0.02]} at={[0, y, 0.022]} color="#fffaf0" radius={0.01} />
              ))}
            </Group>
          </Group>
        );
      })}
    </group>
  );
}

function Recipe() {
  return (
    <group>
      <Group at={[-0.18, 0.5, -0.12]} turn={[-0.35, 0.12, 0]}>
        {[-1, 1].map((side) => (
          <Group key={side} at={[side * 0.25, 0, 0]} turn={[0, -side * 0.2, 0]}>
            <Box size={[0.54, 0.8, 0.06]} color="#c0473a" />
            <Box size={[0.48, 0.73, 0.06]} at={[-side * 0.015, 0, 0.03]} color="#fffaf0" />
            {side < 0 ? (
              <>
                <Rod r={0.15} h={0.03} at={[0, 0.14, 0.065]} turn={[Math.PI / 2, 0, 0]} color="#f7dfa8" />
                <Ball r={0.1} scale={[1, 1, 0.35]} at={[0, 0.14, 0.08]} color="#ef8332" />
                {[-0.12, -0.2].map((y) => (
                  <Box key={y} size={[0.3, 0.03, 0.02]} at={[0, y, 0.062]} color="#b9a98e" />
                ))}
              </>
            ) : (
              [0.22, 0.12, 0.02, -0.08, -0.18].map((y) => (
                <Box key={y} size={[0.32, 0.03, 0.02]} at={[0, y, 0.062]} color="#b9a98e" />
              ))
            )}
          </Group>
        ))}
      </Group>
      <Box size={[0.9, 0.12, 0.4]} at={[-0.18, 0.06, -0.1]} color={WOOD} />
      <Group at={[0.4, 0, 0.26]}>
        <Rod r={0.25} top={0.27} h={0.3} at={[0, 0.15, 0]} color="#2f8f86" roughness={0.2} />
        <Rod r={0.285} h={0.045} at={[0, 0.3, 0]} color="#267770" roughness={0.2} />
        <Rod r={0.24} h={0.02} at={[0, 0.325, 0]} color="#ef8332" />
        {[[-0.09, 0.05], [0.08, 0.09], [0.03, -0.09]].map(([x, z]) => (
          <Ball key={x} r={0.05} at={[x, 0.335, z]} color="#7cc24e" />
        ))}
        {[-1, 1].map((side) => (
          <Box key={side} size={[0.12, 0.05, 0.13]} at={[side * 0.31, 0.24, 0]} color="#267770" />
        ))}
        <Rod r={0.02} h={0.42} at={[0.12, 0.48, -0.04]} turn={[0, 0, -0.4]} color={WOOD} />
      </Group>
    </group>
  );
}

/** Stands in for a project that has no model of its own yet. */
function PlainCrate() {
  return (
    <group>
      <Crate width={1} height={0.72} depth={0.72} />
      <Part geometry={roundedBox([1.08, 0.07, 0.8], 0.03)} at={[0, 0.74, 0]} color={WOOD} />
      <Box size={[0.34, 0.24, 0.02]} at={[0, 0.38, 0.4]} color={TRIM} />
    </group>
  );
}

const MODELS: Record<string, ComponentType> = {
  ember: Ember,
  'burger-ai': Burger,
  'waldo-guidewire-policy': Xray,
  mavuno: Farm,
  'anabels-grocery': Groceries,
  anycard: Cards,
  menuvo: Recipe,
};

/** A small handmade model of what a project is about. */
export default function ProjectModel({ id }: { id: string }) {
  const Model = MODELS[id] ?? PlainCrate;
  return <Model />;
}
