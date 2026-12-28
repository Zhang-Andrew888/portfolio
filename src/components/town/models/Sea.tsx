import { useMemo } from 'react';
import { createRandom } from '../../../scripts/random';
import { Box, Group, Part, Rod, Ball, Scatter, extruded, sphere, type Placement, type Vec3 } from './kit';
import Sway from './Sway';
import { TRIM, WOOD } from './parts';
import { SEA_LEVEL } from './town-plan';

function Boat({ at, turn, hull }: { at: Vec3; turn: number; hull: string }) {
  return (
    <Group at={at} turn={[0, turn, 0]}>
      <Part
        geometry={extruded('hull', 0.72, (shape) => {
          shape.moveTo(-0.85, 0.3);
          shape.lineTo(1.05, 0.34);
          shape.quadraticCurveTo(0.75, -0.2, 0, -0.2);
          shape.quadraticCurveTo(-0.75, -0.2, -0.85, 0.3);
        })}
        color={hull}
      />
      <Box size={[1.85, 0.08, 0.8]} at={[0.1, 0.34, 0]} color={TRIM} />
      <Rod r={0.035} h={1.7} at={[0.1, 1.2, 0]} color={WOOD} />
      <Part
        geometry={extruded('mainsail', 0.04, (shape) => {
          shape.moveTo(0, 0);
          shape.lineTo(0.85, 0.05);
          shape.quadraticCurveTo(0.5, 0.8, 0, 1.4);
          shape.lineTo(0, 0);
        })}
        at={[0.16, 0.58, 0]}
        color="#fffaf0"
      />
      <Part
        geometry={extruded('jib', 0.04, (shape) => {
          shape.moveTo(0, 0);
          shape.lineTo(-0.65, 0);
          shape.lineTo(0, 1.05);
          shape.lineTo(0, 0);
        })}
        at={[0.03, 0.62, 0]}
        color="#ffd25e"
      />
    </Group>
  );
}

function Lighthouse({ at }: { at: Vec3 }) {
  return (
    <Group at={at}>
      <Rod r={2} top={1.8} h={0.9} at={[0, 0.3, 0]} color="#d9c6a4" />
      {['#fffaf0', '#c0473a', '#fffaf0', '#c0473a'].map((color, i) => (
        <Rod key={i} r={1 - i * 0.12} top={0.88 - i * 0.12} h={1.2} at={[0, 1.35 + i * 1.2, 0]} color={color} />
      ))}
      <Rod r={0.75} h={0.16} at={[0, 5.6, 0]} color={TRIM} />
      <Ball r={0.45} at={[0, 6.1, 0]} color="#ffe39a" roughness={0.15} />
      <Rod r={0.65} top={0.04} h={0.7} at={[0, 6.8, 0]} color="#2f8f86" />
    </Group>
  );
}

/** Short white wave strokes across the water. */
function Waves() {
  const items = useMemo(() => {
    const random = createRandom(17);
    const waves: Placement[] = [];
    while (waves.length < 700) {
      const x = (random() - 0.5) * 190;
      const z = (random() - 0.5) * 150;
      if (Math.abs(x) < 47 && z < 8 && z > -48) continue;
      waves.push({
        at: [x, SEA_LEVEL + 0.01, z],
        scale: [0.5 + random() * 0.9, 0.02, 0.07],
        color: random() > 0.5 ? '#9fdcea' : '#c9eef5',
      });
    }
    return waves;
  }, []);
  return <Scatter geometry={sphere()} items={items} />;
}

export default function Sea() {
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, SEA_LEVEL, 0]} receiveShadow>
        <circleGeometry args={[600, 96]} />
        <meshStandardMaterial color="#3fa3c4" roughness={0.3} />
      </mesh>
      <Waves />

      {/* Harbour wall and lighthouse. */}
      <Box size={[1.6, 0.9, 17]} at={[-36, SEA_LEVEL + 0.25, 13]} color="#d9c6a4" radius={0.2} />
      <Lighthouse at={[-36, SEA_LEVEL, 23]} />
      {[-18, 14, 30].map((x) => (
        <Group key={x} at={[x, SEA_LEVEL + 0.35, 8]}>
          <Box size={[1.6, 0.25, 6]} color="#b98a5a" />
          {[-2.6, 0, 2.6].map((z) => (
            <Rod key={z} r={0.14} h={1} at={[0.8, -0.1, z]} color={WOOD} />
          ))}
        </Group>
      ))}

      <Sway at={[-9, SEA_LEVEL, 12]} tilt={[0.07, 0, 0.04]} bob={0.08} phase={-9}>
        <Boat at={[0, 0, 0]} turn={0.4} hull="#c0473a" />
      </Sway>
      <Sway at={[11, SEA_LEVEL, 9]} tilt={[0.07, 0, 0.04]} bob={0.08} phase={11}>
        <Boat at={[0, 0, 0]} turn={-1.1} hull="#2f6f8f" />
      </Sway>
      <Sway at={[-21, SEA_LEVEL, 10]} tilt={[0.07, 0, 0.04]} bob={0.08} phase={-21}>
        <Boat at={[0, 0, 0]} turn={1.5} hull="#e0a93b" />
      </Sway>
      <Sway at={[17, SEA_LEVEL, 11]} tilt={[0.07, 0, 0.04]} bob={0.08} phase={17}>
        <Boat at={[0, 0, 0]} turn={1.7} hull="#4f8a5b" />
      </Sway>
      <Sway at={[33.5, SEA_LEVEL, 10]} tilt={[0.07, 0, 0.04]} bob={0.08} phase={33.5}>
        <Boat at={[0, 0, 0]} turn={1.4} hull="#c0473a" />
      </Sway>
      <Sway at={[-29, SEA_LEVEL, 27]} tilt={[0.07, 0, 0.04]} bob={0.08} phase={-29}>
        <Boat at={[0, 0, 0]} turn={-0.3} hull="#2f6f8f" />
      </Sway>
      <Sway at={[31, SEA_LEVEL, 30]} tilt={[0.07, 0, 0.04]} bob={0.08} phase={31}>
        <Boat at={[0, 0, 0]} turn={2.6} hull="#e0a93b" />
      </Sway>
    </group>
  );
}
