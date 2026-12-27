import { LatheGeometry, Path, TorusGeometry, Vector2 } from 'three';
import Clock from './Clock';
import { Ball, Box, Group, Part, Rod, Scatter, extruded, roundedBox, tube, type Placement, type Vec3 } from './kit';
import { ArchWindow, Door, Roof, TRIM, WOOD } from './parts';
import { Envelope, LetterBasket, MailSack, PAPER, Parcel, Pigeonholes, Postbox, RED } from './Post';
import Sway from './Sway';

const WALL = '#fbefd8';
const CORAL = '#e2735a';
const TEAL = '#2f8f86';
const STONE = '#d9cdb8';
const METAL = '#38505a';
const BRASS = '#f3c85b';

/** Where the tower stands, and how wide it is. */
const TOWER: { at: Vec3; width: number; top: number } = { at: [-2.28, 0, 0.62], width: 1.9, top: 5.1 };

const belfryWall = extruded('belfry', 0.14, (shape) => {
  shape.moveTo(-0.82, 0);
  shape.lineTo(0.82, 0);
  shape.lineTo(0.82, 1.32);
  shape.lineTo(-0.82, 1.32);
  shape.lineTo(-0.82, 0);
  const hole = new Path();
  hole.moveTo(-0.46, 0.14);
  hole.lineTo(0.46, 0.14);
  hole.lineTo(0.46, 0.66);
  hole.absarc(0, 0.66, 0.46, 0, Math.PI, false);
  hole.lineTo(-0.46, 0.14);
  shape.holes.push(hole);
});
const bell = new LatheGeometry(
  [[0, 0], [0.09, -0.01], [0.15, -0.08], [0.18, -0.24], [0.21, -0.36], [0.29, -0.45], [0.27, -0.47], [0.2, -0.42], [0, -0.38]].map(([x, y]) => new Vector2(x, y)),
  32,
);

/** Blocks up the corners of the tower, long and short by turns. */
const corners: Placement[] = Array.from({ length: 11 * 2 }, (_, i) => {
  const row = Math.floor(i / 2);
  const side = i % 2 ? 1 : -1;
  const wide = row % 2 ? 0.36 : 0.24;
  return {
    at: [TOWER.at[0] + side * (TOWER.width / 2 + 0.03 - wide / 2), 0.42 + row * 0.42, TOWER.at[2] + TOWER.width / 2],
    scale: [wide, 0.36, 0.1],
    color: TRIM,
  };
});
const stones: Placement[] = Array.from({ length: 13 }, (_, i) => ({
  at: [-1.12 + i * 0.35, 0.15 + (i % 2) * 0.03, 1.53],
  scale: [0.33, 0.24 + (i % 3) * 0.05, 0.12],
  color: ['#d9cdb8', '#cbbda4', '#e5dbc8'][(i * 5) % 3],
}));

function Tower() {
  const { at, width, top } = TOWER;
  const front = width / 2;
  return (
    <>
      <Scatter geometry={roundedBox([1, 1, 1], 0.1)} items={corners} />
      <Group at={at}>
        <Box size={[width + 0.24, 0.3, width + 0.24]} at={[0, 0.15, 0]} color={STONE} />
        <Box size={[width, top, width]} at={[0, top / 2, 0]} color={CORAL} radius={0.08} />
        <ArchWindow at={[0, 1.15, front]} width={0.5} height={0.95} shutters={TEAL} flowers />
        <Box size={[width + 0.1, 0.12, width + 0.1]} at={[0, 3.05, 0]} color={TRIM} />
        <Clock r={0.66} at={[0, 4.05, front + 0.06]} />
        <Box size={[width + 0.3, 0.2, width + 0.3]} at={[0, top + 0.02, 0]} color={TRIM} />
        {[0, 1, 2, 3].map((i) => (
          <Group key={i} at={[0, top + 0.1, 0]} turn={[0, (i * Math.PI) / 2, 0]}>
            <Part geometry={belfryWall} at={[0, 0, 0.72]} color={i % 2 ? '#d9674f' : CORAL} />
            <Box size={[1.1, 0.07, 0.24]} at={[0, 0.15, 0.74]} color={TRIM} />
          </Group>
        ))}
        <Sway at={[0, top + 1.18, 0]} tilt={[0, 0, 0.32]} speed={2.2}>
          <Rod r={0.03} h={0.2} color={METAL} />
          <Part geometry={bell} at={[0, -0.06, 0]} scale={1.15} color="#eeb53c" roughness={0.18} />
          <Ball r={0.07} at={[0, -0.6, 0]} color={METAL} />
        </Sway>
        <Box size={[width + 0.16, 0.16, width + 0.16]} at={[0, top + 1.48, 0]} color={TRIM} />
        {/* Courses of tiles, each a little smaller than the one below. */}
        {[0, 1, 2, 3, 4, 5, 6].map((i) => (
          <Rod
            key={i}
            r={1.62 - i * 0.225}
            top={1.42 - i * 0.225}
            h={0.26}
            sides={4}
            at={[0, top + 1.68 + i * 0.235, 0]}
            turn={[0, Math.PI / 4, 0]}
            color={i % 2 ? '#37a096' : TEAL}
          />
        ))}
        <Rod r={0.035} h={0.8} at={[0, top + 3.5, 0]} color={BRASS} roughness={0.2} />
        <Ball r={0.13} at={[0, top + 3.36, 0]} color={BRASS} roughness={0.2} />
        <Sway at={[0, top + 3.86, 0]} tilt={[0, 0.5, 0]} speed={0.5}>
          <Envelope size={[0.56, 0.36]} color="#ffe39a" />
        </Sway>
      </Group>
    </>
  );
}

/** The front window, with the counter and pigeonholes inside. */
function CounterWindow({ at }: { at: Vec3 }) {
  const width = 2.4;
  const height = 1.36;
  return (
    <Group at={at}>
      <Box size={[width + 0.2, height + 0.2, 0.1]} at={[0, height / 2, 0]} color={TRIM} />
      <mesh geometry={roundedBox([width, height, 0.04])} position={[0, height / 2, 0.05]}>
        <meshBasicMaterial color="#f8d79a" />
      </mesh>
      <Pigeonholes size={[2.1, 0.84, 0.1]} columns={9} rows={4} at={[0, 0.46, 0.13]} seed={5} />
      <Box size={[width - 0.1, 0.34, 0.2]} at={[0, 0.17, 0.26]} color="#a9683a" />
      <Box size={[width - 0.04, 0.06, 0.28]} at={[0, 0.36, 0.27]} color="#d9a05e" />
      <Parcel size={[0.34, 0.2, 0.18]} at={[-0.78, 0.39, 0.27]} />
      <Parcel size={[0.2, 0.13, 0.15]} at={[-0.8, 0.59, 0.27]} color="#d9a56a" />
      <Group at={[-0.12, 0.5, 0.3]} turn={[-0.2, 0, 0]}>
        <Envelope size={[0.34, 0.22]} />
      </Group>
      {/* Scales. */}
      <Group at={[0.62, 0.39, 0.27]}>
        <Box size={[0.22, 0.14, 0.14]} at={[0, 0.07, 0]} color={TEAL} />
        <Rod r={0.06} h={0.02} at={[0, 0.08, 0.075]} turn={[Math.PI / 2, 0, 0]} color={PAPER} />
        <Rod r={0.15} h={0.025} at={[0, 0.18, 0]} color={BRASS} roughness={0.2} />
        <Box size={[0.18, 0.09, 0.1]} at={[0, 0.235, 0]} color="#c98f56" />
      </Group>
      {[-0.5, 0, 0.5].map((x) => (
        <Box key={x} size={[0.055, x ? height : 0.36, 0.06]} at={[x * width * 0.67, x ? height / 2 : height - 0.18, 0.46]} color={TRIM} />
      ))}
      {[-1, 1].map((side) => (
        <Box key={side} size={[0.1, height, 0.46]} at={[(side * width) / 2, height / 2, 0.26]} color={TRIM} />
      ))}
      <Box size={[width + 0.1, 0.05, 0.06]} at={[0, height - 0.36, 0.46]} color={TRIM} />
      <Box size={[width + 0.24, 0.1, 0.62]} at={[0, -0.02, 0.26]} color={TRIM} />
      <Box size={[width + 0.16, 0.1, 0.56]} at={[0, height + 0.02, 0.24]} color={TRIM} />
      <Box size={[width + 0.3, 0.09, 0.7]} at={[0, height + 0.18, 0.26]} turn={[0.36, 0, 0]} color={TEAL} />
    </Group>
  );
}

const wheel = new TorusGeometry(0.34, 0.035, 10, 40);
const rim = new TorusGeometry(0.29, 0.014, 8, 40);
const guard = new TorusGeometry(0.4, 0.026, 8, 24, Math.PI * 0.8);
const FRAME: readonly (readonly [Vec3, Vec3])[] = [
  [[-0.5, 0.36, 0], [-0.04, 0.34, 0]],
  [[-0.5, 0.36, 0], [-0.2, 0.8, 0]],
  [[-0.04, 0.34, 0], [-0.24, 0.92, 0]],
  [[-0.04, 0.34, 0], [0.36, 0.78, 0]],
  [[-0.18, 0.76, 0], [0.34, 0.86, 0]],
  [[0.5, 0.36, 0], [0.32, 1, 0]],
];
const frame = FRAME.map(([from, to]) => tube([from, to], 0.028, 4, 8));
const handlebar = tube([[0.24, 1.06, 0.26], [0.34, 1.04, 0.2], [0.32, 1.02, 0], [0.34, 1.04, -0.2], [0.24, 1.06, -0.26]], 0.022, 24, 8);

/** The delivery bicycle. It points along +x. */
function Bicycle({ at, turn }: { at: Vec3; turn: number }) {
  return (
    <Group at={at} turn={[0.05, turn, 0]}>
      {[-0.5, 0.5].map((x) => (
        <Group key={x} at={[x, 0.37, 0]}>
          <Part geometry={wheel} color="#3a3f45" />
          <Part geometry={rim} color="#e8edee" roughness={0.2} />
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <Rod key={i} r={0.007} h={0.58} sides={6} turn={[0, 0, (i * Math.PI) / 6]} color="#c9d3d6" />
          ))}
          <Rod r={0.04} h={0.12} turn={[Math.PI / 2, 0, 0]} color={BRASS} />
          <Part geometry={guard} turn={[0, 0, x < 0 ? 0.5 : 0.2]} color={RED} roughness={0.2} />
        </Group>
      ))}
      {frame.map((geometry, i) => (
        <Part key={i} geometry={geometry} color={RED} roughness={0.2} />
      ))}
      <Part geometry={handlebar} color="#c9d3d6" roughness={0.2} />
      <Ball r={0.13} scale={[1.2, 0.45, 0.8]} at={[-0.25, 0.95, 0]} color={WOOD} />
      <Rod r={0.09} h={0.03} at={[-0.04, 0.34, 0.05]} turn={[Math.PI / 2, 0, 0]} color="#c9d3d6" roughness={0.2} />
      <Box size={[0.12, 0.03, 0.09]} at={[0.05, 0.24, 0.1]} color="#3a3f45" />
      <LetterBasket at={[0.6, 0.8, 0]} scale={1.05} />
      <Box size={[0.42, 0.03, 0.2]} at={[-0.6, 0.8, 0]} color={METAL} />
      <Parcel size={[0.34, 0.2, 0.26]} at={[-0.62, 0.81, 0]} />
    </Group>
  );
}

function Bench({ at, turn }: { at: Vec3; turn: number }) {
  return (
    <Group at={at} turn={[0, turn, 0]}>
      {[-0.5, 0.5].map((x) => (
        <Group key={x} at={[x, 0, 0]}>
          <Box size={[0.07, 0.36, 0.36]} at={[0, 0.18, 0]} color={METAL} />
          <Box size={[0.07, 0.5, 0.06]} at={[0, 0.55, -0.2]} turn={[-0.16, 0, 0]} color={METAL} />
        </Group>
      ))}
      {[-0.12, 0.02, 0.16].map((z) => (
        <Box key={z} size={[1.3, 0.05, 0.12]} at={[0, 0.39, z]} color="#c98a50" />
      ))}
      {[0.55, 0.72].map((y) => (
        <Box key={y} size={[1.3, 0.12, 0.05]} at={[0, y, -0.17 - (y - 0.55) * 0.16]} turn={[-0.16, 0, 0]} color="#c98a50" />
      ))}
    </Group>
  );
}

/** The post office, under the town's clock tower. */
export default function PostOffice() {
  return (
    <group>
      <Box size={[4.65, 0.24, 3.25]} at={[0.9, 0.12, 0]} color={STONE} />
      <Scatter geometry={roundedBox([1, 1, 1], 0.12)} items={stones} />
      <Box size={[4.4, 3.2, 3]} at={[0.9, 1.6, 0]} color={WALL} radius={0.12} />
      <Box size={[4.55, 0.18, 3.15]} at={[0.9, 3.25, 0]} color={TRIM} />
      <Roof width={4.1} depth={3} rise={1.35} wall={WALL} at={[1.05, 3.32, 0]} seed={19} />
      <Tower />

      <Door at={[-0.55, 0.06, 1.5]} color={RED} width={0.9} height={1.5} />
      <Box size={[1.4, 0.12, 0.62]} at={[-0.55, 0.06, 1.78]} color={STONE} />
      <Group at={[-0.52, 2.44, 1.6]} turn={[Math.PI / 2, 0, 0]}>
        <Rod r={0.66} h={0.12} sides={48} color={BRASS} roughness={0.2} />
        <Rod r={0.59} h={0.15} sides={48} color={TEAL} />
      </Group>
      <Group at={[-0.52, 2.44, 1.71]}>
        <Envelope size={[0.86, 0.57]} />
      </Group>
      <CounterWindow at={[1.56, 0.46, 1.5]} />
      {[0.86, 2.26].map((x) => (
        <ArchWindow key={x} at={[x, 2.46, 1.5]} width={0.44} height={0.6} shutters={TEAL} flowers />
      ))}

      <Postbox at={[-1.62, 0, 2.2]} scale={0.95} />
      <MailSack at={[-2.75, 0, 2.2]} turn={0.2} />
      <MailSack at={[-3.45, 0, 1.9]} turn={-0.3} scale={0.85} open />
      <Bicycle at={[1.75, 0, 2.75]} turn={-0.16} />
      <Parcel size={[0.72, 0.46, 0.56]} at={[3.4, 0, 1.9]} turn={0.2} />
      <Parcel size={[0.5, 0.34, 0.42]} at={[3.36, 0.46, 1.9]} turn={-0.25} color="#d9a56a" />
      <Parcel size={[0.4, 0.3, 0.36]} at={[2.86, 0, 2.02]} turn={-0.2} color="#d9a56a" />
      <Bench at={[-3.55, 0, 3.7]} turn={0.35} />
    </group>
  );
}
