import { Path, TorusGeometry } from 'three';
import { createRandom } from '../../../scripts/random';
import Bulbs from './Bulbs';
import Cat from './Cat';
import Cloth from './Cloth';
import { Fire } from './Fire';
import { Ball, Box, Group, Part, Rod, Scatter, extruded, roundedBox, sphere, tube, type Placement, type Vec3 } from './kit';
import { ArchWindow, Door, Roof, TRIM, WOOD } from './parts';

const WALL = '#f08f6e';
const STONE = '#d9cdb8';
const OLIVE = '#5f7d45';
const RED = '#c0473a';
const METAL = '#38505a';

const swirl = [0.27, 0.205, 0.14, 0.075].map((r) => new TorusGeometry(r, 0.043, 10, 36));
const strand = tube([[0.2, 0.18, 0.02], [0.3, 0.08, 0.03], [0.3, -0.12, 0.03], [0.4, -0.16, 0.03]], 0.04, 24, 8);
/** A fork with spaghetti wound round it: the restaurant's sign, with no words needed. */
function SpaghettiEmblem({ at }: { at: Vec3 }) {
  return (
    <Group at={at}>
      <Rod r={0.5} h={0.08} sides={48} turn={[Math.PI / 2, 0, 0]} color={RED} />
      <Rod r={0.44} h={0.1} sides={48} turn={[Math.PI / 2, 0, 0]} color="#fffaf0" />
      <Group at={[-0.06, -0.08, 0.09]}>
        {swirl.map((geometry, i) => (
          <Part key={i} geometry={geometry} at={[0, 0, i * 0.022]} color={i % 2 ? '#f0ae35' : '#ffd25e'} roughness={0.3} />
        ))}
        <Part geometry={strand} color="#ffd25e" roughness={0.3} />
        <Group at={[0.03, 0.03, 0.15]} turn={[0, 0, Math.PI - 0.7]} scale={1.15}>
          <Box size={[0.075, 0.5, 0.05]} at={[0, -0.36, 0]} color={METAL} roughness={0.2} />
          <Box size={[0.29, 0.1, 0.05]} at={[0, -0.09, 0]} color={METAL} roughness={0.2} />
          {[-0.115, 0, 0.115].map((x) => (
            <Box key={x} size={[0.055, 0.3, 0.05]} at={[x, 0.06, 0]} color={METAL} roughness={0.2} />
          ))}
        </Group>
      </Group>
    </Group>
  );
}

const ovenMouth = extruded('oven-mouth', 0.14, (shape) => {
  shape.absarc(0, 0.42, 0.62, 0, Math.PI, false);
  shape.lineTo(-0.62, 0);
  shape.lineTo(0.62, 0);
  shape.lineTo(0.62, 0.42);
  const hole = new Path();
  hole.moveTo(-0.36, 0.12);
  hole.lineTo(0.36, 0.12);
  hole.lineTo(0.36, 0.4);
  hole.absarc(0, 0.4, 0.36, 0, Math.PI, false);
  hole.lineTo(-0.36, 0.12);
  shape.holes.push(hole);
});

/** A place laid for dinner. */
function Setting({ at }: { at: Vec3 }) {
  return (
    <Group at={at}>
      <Rod r={0.15} h={0.025} at={[0, 0.013, 0]} color="#fffaf0" roughness={0.2} />
      <Ball r={0.085} scale={[1, 0.6, 1]} at={[0, 0.045, 0]} color="#ffd25e" />
      <Ball r={0.035} at={[0, 0.1, 0]} color={RED} roughness={0.2} />
    </Group>
  );
}

/** The front window, with the oven lit and tables laid inside. */
function DiningWindow({ at }: { at: Vec3 }) {
  const width = 2.7;
  const height = 1.32;
  return (
    <Group at={at}>
      <Box size={[width + 0.2, height + 0.2, 0.1]} at={[0, height / 2, 0]} color={TRIM} />
      <mesh geometry={roundedBox([width, height, 0.04])} position={[0, height / 2, 0.06]}>
        <meshBasicMaterial color="#f6b96a" />
      </mesh>
      <Group at={[0.1, 0.1, 0.12]}>
        <Part geometry={ovenMouth} color="#c9674a" />
        <Box size={[0.8, 0.72, 0.02]} at={[0, 0.42, -0.08]} color="#4a2219" />
        <Fire at={[0, 0.14, -0.02]} scale={0.8} />
      </Group>
      {[-0.86, 1.02].map((x, i) => (
        <Group key={x} at={[x, 0, 0.27]}>
          <Rod r={0.22} h={0.3} at={[0, 0.15, 0]} color={WOOD} />
          <Cloth size={[0.36]} drop={0.2} at={[0, 0.36, 0]} color={i ? OLIVE : RED} />
          <Setting at={[-0.12, 0.36, 0.08]} />
          <Rod r={0.05} h={0.2} at={[0.13, 0.46, -0.02]} color="#3f7d55" roughness={0.15} />
          <Rod r={0.02} h={0.12} at={[0.13, 0.6, -0.02]} color="#3f7d55" roughness={0.15} />
        </Group>
      ))}
      {/* Pans over the oven. */}
      {[-1.1, -0.72, 0.92, 1.2].map((x) => (
        <Group key={x} at={[x, 0.98, 0.16]}>
          <Rod r={0.11} h={0.05} turn={[Math.PI / 2, 0, 0]} color="#d9794a" roughness={0.18} />
          <Box size={[0.03, 0.2, 0.03]} at={[0, 0.18, 0]} color={METAL} />
        </Group>
      ))}
      {[-0.5, 0, 0.5].map((x) => (
        <Box key={x} size={[0.055, x ? height : 0.42, 0.06]} at={[x * width * 0.67, x ? height / 2 : height - 0.21, 0.46]} color={TRIM} />
      ))}
      {[-1, 1].map((side) => (
        <Box key={side} size={[0.1, height, 0.46]} at={[(side * width) / 2, height / 2, 0.26]} color={TRIM} />
      ))}
      <Box size={[width + 0.1, 0.05, 0.06]} at={[0, height - 0.42, 0.46]} color={TRIM} />
      <Box size={[width + 0.24, 0.1, 0.62]} at={[0, -0.02, 0.26]} color={TRIM} />
      <Box size={[width + 0.16, 0.1, 0.56]} at={[0, height + 0.02, 0.24]} color={TRIM} />
    </Group>
  );
}

const random = createRandom(23);
const leaf = (x: number, y: number, z: number): Placement => ({
  at: [x, y, z],
  turn: [0, 0, random() * 3],
  scale: [0.1 + random() * 0.07, 0.07 + random() * 0.05, 0.055],
  color: ['#5f9a45', '#4f8a3f', '#7cb455'][Math.floor(random() * 3)],
});
/** A vine up the left corner that spreads along the wall over the door. */
const vine = [
  ...Array.from({ length: 58 }, () => {
    const t = random();
    return leaf(-2.38 + Math.sin(t * 9) * 0.07 + (random() - 0.5) * 0.24, 0.2 + t * 2.85, 1.53);
  }),
  ...Array.from({ length: 46 }, () => {
    const t = random();
    return leaf(-2.4 + t * 1.9, 3.05 + Math.sin(t * 8) * 0.05 + (random() - 0.5) * 0.2, 1.56);
  }),
];
const grapes: Placement[] = [[-2.25, 2.72], [-1.9, 2.84], [-0.85, 2.86]].flatMap(([x, y]) =>
  [[0, 0], [0.07, 0.02], [-0.07, 0.02], [0.035, -0.06], [-0.035, -0.06], [0, -0.12]].map(([dx, dy]) => ({
    at: [x + dx, y + dy, 1.62] as const,
    scale: [0.045, 0.045, 0.045] as const,
    color: '#8a5a9c',
  })),
);

/** Stones along the foot of the wall. */
const stones: Placement[] = Array.from({ length: 15 }, (_, i) => ({
  at: [-2.45 + i * 0.35, 0.15 + (i % 2) * 0.03, 1.53],
  scale: [0.33, 0.24 + (i % 3) * 0.05, 0.12],
  color: ['#d9cdb8', '#cbbda4', '#e5dbc8'][(i * 5) % 3],
}));

function Fruit({ at, turn, color, fruit }: { at: Vec3; turn: number; color: string; fruit: string }) {
  return (
    <Group at={at} turn={[0, turn, 0]}>
      <Box size={[0.62, 0.26, 0.46]} at={[0, 0.14, 0]} color={color} />
      {[0.08, 0.2].map((y) => (
        <Box key={y} size={[0.65, 0.05, 0.49]} at={[0, y, 0]} color={WOOD} />
      ))}
      {[-0.19, 0, 0.19].flatMap((x) => [-0.11, 0.11].map((z) => <Ball key={`${x}${z}`} r={0.105} at={[x, 0.3, z]} color={fruit} roughness={0.2} />))}
      <Ball r={0.105} at={[0.06, 0.43, 0]} color={fruit} roughness={0.2} />
    </Group>
  );
}

const HERBS = ['#5fae4e', '#4f8a5b', '#7cc25a', '#6f9a7a', '#5fae4e', '#4f9a45', '#7cc25a'];

/** A round table laid for two, under an umbrella with coloured panels. */
function Table({ at, shade, check, turn = 0 }: { at: Vec3; shade: string; check: string; turn?: number }) {
  return (
    <Group at={at} turn={[0, turn, 0]}>
      <Rod r={0.3} top={0.26} h={0.08} at={[0, 0.04, 0]} color={METAL} />
      <Rod r={0.045} h={1.95} at={[0, 0.98, 0]} color="#fff3dc" />
      <Cloth size={[0.56]} drop={0.24} at={[0, 0.72, 0]} color={check} />
      <Setting at={[-0.28, 0.72, 0.16]} />
      <Setting at={[0.3, 0.72, 0.06]} />
      <Ball r={0.09} scale={[1, 0.7, 1]} at={[0.02, 0.76, 0.34]} color="#e3a552" />
      <Rod r={0.045} h={0.2} at={[0.06, 0.82, -0.24]} color="#3f7d55" roughness={0.15} />
      <Rod r={0.018} h={0.12} at={[0.06, 0.96, -0.24]} color="#3f7d55" roughness={0.15} />
      <Group at={[0, 1.78, 0]}>
        <Rod r={0.98} top={0.05} h={0.42} sides={10} at={[0, 0.03, 0]} color={shade} />
        {Array.from({ length: 10 }, (_, i) => {
          const angle = ((i + 0.5) / 10) * Math.PI * 2;
          return <Ball key={i} r={0.21} scale={[0.35, 0.42, 1.3]} at={[Math.cos(angle) * 0.9, -0.19, Math.sin(angle) * 0.9]} turn={[0, -angle, 0]} color={i % 2 ? '#fffaf0' : shade} />;
        })}
        <Ball r={0.06} at={[0, 0.29, 0]} color="#fff3dc" />
      </Group>
      {[-0.86, 0.86].map((x) => (
        <Group key={x} at={[x, 0, 0]}>
          <Rod r={0.19} top={0.23} h={0.4} at={[0, 0.2, 0]} color={WOOD} />
          <Rod r={0.24} h={0.07} at={[0, 0.42, 0]} color={check} />
        </Group>
      ))}
    </Group>
  );
}

/** Where a menu stands by the door, too small to read. */
function MenuStand({ at, turn }: { at: Vec3; turn: number }) {
  return (
    <Group at={at} turn={[0, turn, 0]}>
      {[-1, 1].map((side) => (
        <Group key={side} at={[0, 0.42, side * 0.12]} turn={[-side * 0.26, 0, 0]}>
          <Box size={[0.56, 0.86, 0.05]} color={WOOD} />
          <Box size={[0.46, 0.74, 0.02]} at={[0, 0, side * 0.022]} color="#2f3b38" radius={0.01} />
          {side > 0 &&
            [0.24, 0.1, -0.02, -0.14, -0.26].map((y, i) => (
              <Box key={y} size={[i ? 0.3 - (i % 2) * 0.08 : 0.22, 0.03, 0.01]} at={[0, y, 0.037]} color={i ? '#fffaf0' : '#ffd25e'} radius={0.004} />
            ))}
        </Group>
      ))}
    </Group>
  );
}

const POSTS: readonly Vec3[] = [[-4.5, 2.75, 1.7], [4.5, 2.75, 1.5]];

/** A trattoria with a striped awning, a wood oven and tables outside. */
export default function Restaurant() {
  return (
    <group>
      <Box size={[5.25, 0.24, 3.25]} at={[0, 0.12, 0]} color={STONE} />
      <Scatter geometry={roundedBox([1, 1, 1], 0.12)} items={stones} />
      <Box size={[5, 3.2, 3]} at={[0, 1.6, 0]} color={WALL} radius={0.12} />
      <Box size={[5.15, 0.18, 3.15]} at={[0, 3.25, 0]} color={TRIM} />
      <Roof width={5} depth={3} rise={1.35} wall={WALL} at={[0, 3.32, 0]} seed={13} />
      <Box size={[0.8, 2.2, 0.8]} at={[1.7, 4.4, -0.6]} color="#d98a62" />
      {[3.95, 4.25, 4.55, 4.85, 5.15].map((y, row) =>
        [-0.24, 0.02, 0.28].map((x) => (
          <Box key={`${y}${x}`} size={[0.22, 0.12, 0.05]} at={[1.7 + x - (row % 2) * 0.05, y, -0.2]} color={(row + Math.round(x * 10)) % 2 ? '#c8744f' : '#e6a27c'} radius={0.02} />
        )),
      )}
      <Box size={[1, 0.2, 1]} at={[1.7, 5.55, -0.6]} color={TRIM} />

      <Door at={[-1.55, 0.06, 1.5]} color="#3f7d55" width={0.9} height={1.5} />
      <Box size={[1.5, 0.12, 0.62]} at={[-1.55, 0.06, 1.78]} color={STONE} />
      <DiningWindow at={[0.88, 0.46, 1.5]} />
      <SpaghettiEmblem at={[-1.55, 2.58, 1.72]} />
      <Rod r={0.06} h={0.2} at={[-1.55, 2.58, 1.6]} turn={[Math.PI / 2, 0, 0]} color={METAL} />
      <Cat at={[0.92, 2.2, 1.86]} turn={[0.3, -0.15, 0]} scale={0.62} />
      {[0.15, 1.65].map((x) => (
        <ArchWindow key={x} at={[x, 2.42, 1.5]} width={0.44} height={0.6} shutters={OLIVE} flowers />
      ))}
      <Scatter geometry={sphere()} items={vine} />
      <Scatter geometry={sphere()} items={grapes} roughness={0.2} />
      {Array.from({ length: 11 }, (_, i) => (
        <Group key={i} at={[-2.3 + i * 0.46, 1.98, 1.95]} turn={[0.42, 0, 0]}>
          <Box size={[0.45, 0.09, 1]} color={i % 2 ? '#fffaf0' : RED} />
          <Ball r={0.2} scale={[1.1, 0.6, 0.4]} at={[0, -0.03, 0.5]} color={i % 2 ? '#fffaf0' : RED} />
        </Group>
      ))}

      {/* Herbs under the window. */}
      <Group at={[0.88, 0, 2.22]}>
        <Box size={[2.3, 0.26, 0.4]} at={[0, 0.13, 0]} color="#a9603a" />
        {HERBS.map((color, i) => (
          <Group key={i} at={[-0.96 + i * 0.32, 0.3, 0]}>
            <Ball r={0.14} scale={[1, 0.85 + (i % 3) * 0.2, 1]} color={color} />
            <Ball r={0.09} at={[0.09, 0.09, 0.07]} color={color} />
            {i % 3 === 1 && <Ball r={0.05} at={[-0.02, 0.1, 0.12]} color="#dc4433" roughness={0.2} />}
          </Group>
        ))}
      </Group>
      <Fruit at={[2.62, 0, 2.2]} turn={-0.3} color="#c98a50" fruit="#e2473a" />
      <Fruit at={[3.3, 0, 1.75]} turn={0.25} color="#d9a566" fruit="#ffd43f" />
      <MenuStand at={[-0.82, 0, 2.16]} turn={0.2} />

      <Table at={[-3.6, 0, 2.7]} shade={RED} check={RED} turn={0.4} />
      <Table at={[3.98, 0, 2.35]} shade="#3f7d55" check={OLIVE} turn={-0.4} />
      <Table at={[2.75, 0, 4.1]} shade="#ffc93f" check="#e0a93b" turn={0.15} />

      {POSTS.map((top, i) => (
        <Group key={i}>
          <Rod r={0.05} h={top[1]} at={[top[0], top[1] / 2, top[2]]} color={METAL} />
          <Ball r={0.08} at={top} color="#f3c85b" roughness={0.2} />
          <Bulbs from={[i ? 2.5 : -2.5, 3.1, 1.6]} to={top} sag={0.22} count={8} size={0.065} />
        </Group>
      ))}
    </group>
  );
}
