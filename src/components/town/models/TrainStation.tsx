import { CylinderGeometry, DoubleSide, ExtrudeGeometry, MeshBasicMaterial, MeshStandardMaterial, Path, Shape, TorusGeometry, type BufferGeometry } from 'three';
import { Ball, Box, Group, Part, Rod, Scatter, arch, cylinder, extruded, paint, roundedBox, sphere, type Placement, type Vec3 } from './kit';
import { Roof } from './parts';
import { bricks, lettering } from '../room/textures';
import { ALCOVE, BRASS, BRICKS, EDGING, IRON, LAMPLIGHT, MORTAR, PAVING, SANDSTONE, SIGN } from './station-look';

const SLATE = ['#376b5f', IRON];
const GREEN = { tiles: SLATE, under: IRON, ridge: IRON };

const SIDES = [-1, 1] as const;
const ALONG: Vec3 = [Math.PI / 2, 0, 0];

/** The hall stands across the track, which runs along x through the middle of it. The whole train fits inside. */
const WIDTH = 9;
const HALF = 2.4;
const WALL = 2.65;
/** How high the glass roof is for its width. */
const FLAT = 0.74;
const THICK = 0.2;
/** The entrance stands out in front of the hall, between the engine and its carriage. */
const FRONT = { width: 2.4, height: 3.5, back: 2.2, z: 2.95 };
const TOWER = { x: 4.45, width: 1, height: 3.55 };
const BAYS = [-3.27, -1.93, 1.93, 3.27];
const ARCH = { width: 1.1, height: 2.36, sill: 0.3 };

let brickwork: MeshStandardMaterial | undefined;
let sign: MeshBasicMaterial | undefined;

/** Lays bricks of one size over a shape, whichever way each face looks. */
function bricked(shape: BufferGeometry) {
  const geometry = shape.clone();
  const { position, normal, uv } = geometry.attributes;
  for (let i = 0; i < position.count; i += 1) {
    const [x, y, z] = [Math.abs(normal.getX(i)), Math.abs(normal.getY(i)), Math.abs(normal.getZ(i))];
    uv.setXY(i, x > z ? position.getZ(i) : position.getX(i), y > Math.max(x, z) ? position.getZ(i) : position.getY(i));
  }
  return geometry;
}

/** A part of the building in the same brickwork as the room inside. `geometry` comes from `bricked`. */
function Brick({ geometry, at, turn }: { geometry: BufferGeometry; at?: Vec3; turn?: Vec3 }) {
  brickwork ??= new MeshStandardMaterial({ map: bricks(BRICKS, MORTAR, [1.5, 1.5]), roughness: 0.85 });
  return <mesh geometry={geometry} material={brickwork} position={at as [number, number, number]} rotation={turn as [number, number, number]} castShadow receiveShadow />;
}

/** The sign that hangs over the platform inside. */
function PlatformSign({ at }: { at: Vec3 }) {
  sign ??= new MeshBasicMaterial({ map: lettering([SIGN.text], [1, 1], SIGN.fill, SIGN.ink), toneMapped: false });
  return (
    <Group at={at}>
      <Rod r={0.35} h={0.08} turn={ALONG} color={BRASS} />
      <mesh material={sign} position={[0, 0, 0.045]}>
        <circleGeometry args={[0.3, 40]} />
      </mesh>
    </Group>
  );
}

/** An opening with a round top. */
function hole(x: number, width: number, height: number, sill = 0) {
  const half = width / 2;
  const path = new Path();
  path.moveTo(x - half, sill);
  path.lineTo(x + half, sill);
  path.lineTo(x + half, height - half);
  path.absarc(x, height - half, half, 0, Math.PI, false);
  path.lineTo(x - half, sill);
  return path;
}

function wall(width: number, holes: Path[]) {
  const shape = new Shape();
  shape.moveTo(-width / 2, 0);
  shape.lineTo(width / 2, 0);
  shape.lineTo(width / 2, WALL);
  shape.lineTo(-width / 2, WALL);
  shape.holes = holes;
  return bricked(new ExtrudeGeometry(shape, { depth: THICK, bevelEnabled: false, curveSegments: 20 }).translate(0, 0, -THICK / 2));
}

/** A stone band around an arch, open at the foot. */
const surround = (width: number, height: number, sill = 0, band = 0.1) =>
  extruded(
    `surround:${width}:${height}:${sill}`,
    0.06,
    (shape) => {
      const inner = width / 2;
      const outer = inner + band;
      const spring = height - inner;
      shape.moveTo(outer, sill);
      shape.lineTo(outer, spring);
      shape.absarc(0, spring, outer, 0, Math.PI, false);
      shape.lineTo(-outer, sill);
      shape.lineTo(-inner, sill);
      shape.lineTo(-inner, spring);
      shape.absarc(0, spring, inner, Math.PI, 0, true);
      shape.lineTo(inner, sill);
    },
    0.015,
  );

/** Tall arches along each side, and one at each end for the train. */
const side = wall(WIDTH, BAYS.map((x) => hole(x, ARCH.width, ARCH.height, ARCH.sill)));
const END = { width: 2.3, height: 2.4 };
const end = wall(HALF * 2, [hole(0, END.width, END.height)]);

const glass = new MeshStandardMaterial({ color: '#c6ebf4', roughness: 0.08, transparent: true, opacity: 0.26, side: DoubleSide, depthWrite: false });
const vault = new CylinderGeometry(HALF, HALF, WIDTH, 40, 1, true, 0, Math.PI);
const fan = new CylinderGeometry(HALF, HALF, 0.04, 40, 1, false, 0, Math.PI);
const rib = new TorusGeometry(HALF, 0.05, 8, 32, Math.PI);
const endRib = new TorusGeometry(HALF, 0.11, 10, 40, Math.PI);
const halfRing = new TorusGeometry(1, 0.045, 8, 32, Math.PI);

/** Bars that fan out from the middle of a round-topped window, `r` in radius. */
function Fan({ r, bars, width, color, rings = 0.45 }: { r: number; bars: number; width: number; color: string; rings?: number }) {
  return (
    <>
      <Box size={[r * 2, width, width]} color={color} radius={0.01} />
      <Part geometry={halfRing} scale={[r * rings, r * rings, 0.5]} color={color} />
      {Array.from({ length: bars }, (_, i) => {
        const a = ((i + 1) / (bars + 1)) * Math.PI;
        const from = r * rings;
        const middle = (from + r) / 2;
        return <Box key={i} size={[r - from, width, width]} at={[Math.cos(a) * middle, Math.sin(a) * middle, 0]} turn={[0, 0, a]} color={color} radius={0.01} />;
      })}
    </>
  );
}

const crest: Placement[] = Array.from({ length: 31 }, (_, i) => ({ at: [-WIDTH / 2 + 0.15 + i * ((WIDTH - 0.3) / 30), 0, 0], scale: [0.05, 0.08, 0.05], color: BRASS }));

/** A curved roof of glass on iron ribs, with a small raised roof along the top that lets out the steam. */
function GlassRoof() {
  const top = WALL + HALF * FLAT;
  return (
    <>
      <Group at={[0, WALL, 0]} scale={[1, FLAT, 1]}>
        <mesh geometry={vault} material={glass} rotation={[0, 0, Math.PI / 2]} />
        {SIDES.map((x) => (
          <Group key={x} at={[x * (WIDTH / 2 - 0.05), 0, 0]}>
            <mesh geometry={fan} material={glass} rotation={[0, 0, Math.PI / 2]} />
            <Part geometry={endRib} turn={[0, Math.PI / 2, 0]} color={IRON} />
            <Group turn={[0, Math.PI / 2, 0]}>
              <Fan r={HALF} bars={5} width={0.07} color={IRON} />
            </Group>
          </Group>
        ))}
        {Array.from({ length: 11 }, (_, i) => (
          <mesh key={i} geometry={rib} material={paint(IRON)} position={[-WIDTH / 2 + ((i + 1) * WIDTH) / 12, 0, 0]} rotation={[0, Math.PI / 2, 0]} castShadow />
        ))}
        {[0.14, 0.28, 0.72, 0.86].map((turn) => (
          <Rod key={turn} r={0.035} h={WIDTH} at={[0, Math.sin(turn * Math.PI) * HALF, Math.cos(turn * Math.PI) * HALF]} turn={[0, 0, Math.PI / 2]} color={IRON} />
        ))}
      </Group>
      <Group at={[0, top, 0]}>
        <Box size={[WIDTH - 0.1, 0.12, 1]} at={[0, -0.02, 0]} color={IRON} />
        <mesh geometry={roundedBox([WIDTH - 0.5, 0.26, 0.72])} material={glass} position={[0, 0.16, 0]} />
        {SIDES.map((z) => (
          <Scatter
            key={z}
            geometry={roundedBox([0.05, 0.28, 0.05], 0.01)}
            items={Array.from({ length: 13 }, (_, i) => ({ at: [-WIDTH / 2 + 0.3 + (i * (WIDTH - 0.6)) / 12, 0.16, z * 0.36], color: IRON }))}
          />
        ))}
        {SIDES.map((z) => (
          <Box key={z} size={[WIDTH - 0.1, 0.07, 0.62]} at={[0, 0.4, z * 0.25]} turn={[z * 0.42, 0, 0]} color={SLATE[0]} />
        ))}
        <Rod r={0.05} h={WIDTH} at={[0, 0.54, 0]} turn={[0, 0, Math.PI / 2]} color={IRON} />
        <Group at={[0, 0.62, 0]}>
          <Scatter geometry={sphere()} items={crest} roughness={0.2} />
        </Group>
      </Group>
    </>
  );
}

/** Blocks up the corners of a wall, long and short by turns. */
const quoins = (width: number, height: number, z: number, from = 0.45): Placement[] =>
  Array.from({ length: Math.floor((height - from) / 0.3) }, (_, row) =>
    SIDES.map((x): Placement => {
      const wide = row % 2 ? 0.3 : 0.19;
      return { at: [x * (width / 2 + 0.02 - wide / 2), from + row * 0.3, z], scale: [wide, 0.25, 0.07], color: SANDSTONE };
    }),
  ).flat();

const block = () => roundedBox([1, 1, 1], 0.1);

/** Rough stones along the foot of a side wall, with a gap for the entrance. */
const footing: Placement[] = Array.from({ length: 24 }, (_, i): Placement => ({
  at: [-WIDTH / 2 + 0.19 + i * 0.375, 0.13, 0],
  scale: [0.36, 0.24 + (i % 3) * 0.03, 0.1],
  color: PAVING[(i * 5) % 3],
})).filter(({ at: [x] }) => Math.abs(x) > FRONT.width / 2);

/** The slabs of a platform, two deep. */
const paving: Placement[] = Array.from({ length: 32 }, (_, i): Placement => {
  const row = i % 2;
  const column = (i - row) / 2;
  return { at: [-4.07 + column * 0.54 + row * 0.1, 0, row * 0.54 - 0.32], scale: [0.52, 0.08, 0.52], color: PAVING[(column * 7 + row * 5) % 3] };
});

/** Small blocks under the edge of the roof. */
const dentils: Placement[] = Array.from({ length: 40 }, (_, i) => ({
  at: [-WIDTH / 2 + 0.12 + (i * (WIDTH - 0.24)) / 39, WALL - 0.13, 0],
  scale: [0.09, 0.11, 0.1],
  color: SANDSTONE,
}));

/** One long wall of the hall, facing +z. The arches of the far one are blind, like those behind the train inside. */
function SideWall({ blind }: { blind: boolean }) {
  const spring = ARCH.height - ARCH.width / 2;
  return (
    <>
      <Brick geometry={side} />
      <Group at={[0, 0, THICK / 2 + 0.03]}>
        <Scatter geometry={block()} items={footing} />
        <Scatter geometry={block()} items={dentils} />
      </Group>
      {BAYS.map((x) => (
        <Group key={x} at={[x, 0, 0]}>
          <Part geometry={surround(ARCH.width, ARCH.height, ARCH.sill, 0.08)} at={[0, 0, THICK / 2 + 0.02]} color={SANDSTONE} />
          <Box size={[0.15, 0.24, 0.14]} at={[0, ARCH.height + 0.04, THICK / 2 + 0.05]} color={SANDSTONE} radius={0.03} />
          <Box size={[ARCH.width + 0.2, 0.09, 0.36]} at={[0, ARCH.sill, 0.04]} color={SANDSTONE} radius={0.03} />
          {blind ? (
            <>
              <Part geometry={arch(ARCH.width, ARCH.height, 0.04)} color={ALCOVE} roughness={0.9} />
              <Part geometry={surround(ARCH.width, ARCH.height, ARCH.sill, 0.08)} at={[0, 0, -THICK / 2 - 0.02]} color={SANDSTONE} />
            </>
          ) : (
            <Group at={[0, spring, 0]}>
              <Fan r={ARCH.width / 2} bars={3} width={0.04} color={IRON} />
            </Group>
          )}
        </Group>
      ))}
      <Box size={[WIDTH + 0.2, 0.17, 0.46]} at={[0, WALL + 0.03, 0]} color={IRON} />
    </>
  );
}

const towerBody = bricked(roundedBox([TOWER.width, TOWER.height, TOWER.width], 0.05));
const PANE = { width: 0.36, height: 0.86 };

/** A little corner tower with a pointed roof. */
function Tower() {
  const { width, height } = TOWER;
  return (
    <>
      <Box size={[width + 0.16, 0.34, width + 0.16]} at={[0, 0.17, 0]} color={PAVING[0]} />
      <Brick geometry={towerBody} at={[0, height / 2, 0]} />
      <Scatter geometry={block()} items={quoins(width, height - 0.2, width / 2, 0.5)} />
      <Group at={[0, 0.95, width / 2]}>
        <Part geometry={surround(PANE.width, PANE.height, 0, 0.08)} at={[0, 0, 0.03]} color={SANDSTONE} />
        <Part geometry={arch(PANE.width, PANE.height, 0.04)} color={LAMPLIGHT} roughness={0.15} />
        <Box size={[0.03, PANE.height, 0.03]} at={[0, PANE.height / 2, 0.06]} color={IRON} radius={0.01} />
        <Box size={[PANE.width, 0.03, 0.03]} at={[0, PANE.height * 0.45, 0.06]} color={IRON} radius={0.01} />
        <Box size={[PANE.width + 0.24, 0.08, 0.16]} at={[0, -0.03, 0.05]} color={SANDSTONE} radius={0.03} />
      </Group>
      <Box size={[width + 0.1, 0.1, width + 0.1]} at={[0, 2.35, 0]} color={SANDSTONE} />
      <Rod r={0.23} h={0.06} at={[0, 2.88, width / 2]} turn={ALONG} color={SANDSTONE} />
      <Rod r={0.16} h={0.08} at={[0, 2.88, width / 2]} turn={ALONG} color={LAMPLIGHT} roughness={0.15} />
      <Box size={[width + 0.26, 0.15, width + 0.26]} at={[0, height, 0]} color={SANDSTONE} />
      {/* Courses of slates, each a little smaller than the one below. */}
      {Array.from({ length: 6 }, (_, i) => (
        <Part key={i} geometry={cylinder(0.76 - i * 0.142, 0.92 - i * 0.142, 0.24, 4)} at={[0, height + 0.17 + i * 0.2, 0]} turn={[0, Math.PI / 4, 0]} color={SLATE[i % 2]} />
      ))}
      <Rod r={0.025} h={0.4} at={[0, height + 1.45, 0]} color={BRASS} roughness={0.2} />
      <Ball r={0.08} at={[0, height + 1.42, 0]} color={BRASS} roughness={0.2} />
    </>
  );
}

function WallLamp({ at }: { at: Vec3 }) {
  return (
    <Group at={at}>
      <Box size={[0.05, 0.05, 0.18]} at={[0, 0.14, -0.05]} color={IRON} radius={0.015} />
      <Ball r={0.085} color={LAMPLIGHT} roughness={0.15} />
      <Rod r={0.12} top={0.03} h={0.1} at={[0, 0.1, 0]} color={IRON} />
    </Group>
  );
}

const halfRound = (r: number, depth: number) =>
  extruded(`half:${r}`, depth, (shape) => {
    shape.moveTo(-r, 0);
    shape.lineTo(r, 0);
    shape.absarc(0, 0, r, 0, Math.PI, false);
  });

const DOOR = { width: 1.36, height: 1.96 };
/** The big half-round window over the doors. */
const LIGHT = { r: 0.74, y: 2.42 };

const RISE = 0.95;
const frontBody = bricked(roundedBox([FRONT.width, FRONT.height, FRONT.z - FRONT.back], 0.04));
const gable = bricked(
  extruded('station-gable', 0.04, (shape) => {
    shape.moveTo(-FRONT.width / 2, 0);
    shape.lineTo(FRONT.width / 2, 0);
    shape.lineTo(0, RISE);
    shape.lineTo(-FRONT.width / 2, 0);
  }, 0.005),
);

/** A pair of tall doors under a glass canopy, a half-round window, and the platform sign in the gable. */
function Entrance() {
  const { width, height, back, z } = FRONT;
  const deep = z - back;
  return (
    <>
      <Box size={[width + 0.14, 0.34, deep + 0.14]} at={[0, 0.17, back + deep / 2]} color={PAVING[0]} />
      <Brick geometry={frontBody} at={[0, height / 2, back + deep / 2]} />
      <Scatter geometry={block()} items={quoins(width, height, z, 0.5)} />
      <Group at={[0, 0, z]}>
        <Part geometry={surround(DOOR.width, DOOR.height, 0, 0.12)} at={[0, 0, 0.05]} color={SANDSTONE} />
        <Part geometry={arch(DOOR.width, DOOR.height, 0.06)} at={[0, 0, 0.03]} color={IRON} />
        <Box size={[0.035, DOOR.height - 0.02, 0.03]} at={[0, DOOR.height / 2, 0.09]} color="#1f443b" radius={0.01} />
        {SIDES.map((x) => (
          <Group key={x} at={[x * 0.33, 0, 0.075]}>
            <Box size={[0.42, 0.5, 0.04]} at={[0, 0.42, 0]} color={SLATE[0]} radius={0.02} />
            <Box size={[0.42, 0.56, 0.04]} at={[0, 1.08, 0]} color={LAMPLIGHT} roughness={0.15} radius={0.02} />
            <Box size={[0.03, 0.56, 0.05]} at={[0, 1.08, 0]} color={IRON} radius={0.01} />
            <Box size={[0.42, 0.03, 0.05]} at={[0, 1.08, 0]} color={IRON} radius={0.01} />
            <Rod r={0.02} h={0.26} at={[-x * 0.27, 0.86, 0.05]} color={BRASS} roughness={0.2} />
          </Group>
        ))}
        {/* The steps. */}
        <Box size={[DOOR.width + 0.7, 0.07, 0.5]} at={[0, 0.03, 0.26]} color={PAVING[0]} />
        <Box size={[DOOR.width + 0.4, 0.08, 0.3]} at={[0, 0.09, 0.16]} color={PAVING[2]} />
        {/* The canopy. */}
        <Group at={[0, 2.16, 0]}>
          <Group turn={[0.16, 0, 0]}>
            <mesh geometry={roundedBox([width - 0.1, 0.03, 0.62])} material={glass} position={[0, 0, 0.31]} />
            {[-1, -0.5, 0, 0.5, 1].map((x) => (
              <Box key={x} size={[0.045, 0.05, 0.64]} at={[x * (width / 2 - 0.08), 0, 0.31]} color={IRON} radius={0.015} />
            ))}
            <Box size={[width, 0.13, 0.05]} at={[0, -0.02, 0.63]} color={IRON} radius={0.02} />
          </Group>
          {SIDES.map((x) => (
            <Rod key={x} r={0.018} h={0.72} at={[x * (width / 2 - 0.08), 0.14, 0.3]} turn={[-1.02, 0, 0]} color={BRASS} roughness={0.2} />
          ))}
        </Group>
        {SIDES.map((x) => (
          <WallLamp key={x} at={[x * 0.98, 1.4, 0.17]} />
        ))}
        {/* The window over the doors. */}
        <Group at={[0, LIGHT.y, 0]}>
          <Part geometry={halfRound(LIGHT.r + 0.1, 0.05)} at={[0, -0.05, 0.02]} color={SANDSTONE} />
          <Part geometry={halfRound(LIGHT.r, 0.05)} at={[0, 0, 0.05]} color={LAMPLIGHT} roughness={0.15} />
          <Group at={[0, 0.02, 0.1]}>
            <Fan r={LIGHT.r - 0.03} bars={5} width={0.035} color={IRON} rings={0.4} />
          </Group>
        </Group>
      </Group>
      <Box size={[width + 0.22, 0.17, deep + 0.22]} at={[0, height, back + deep / 2]} color={SANDSTONE} />
      <Roof width={deep + 0.04} depth={width} rise={RISE} wall={BRICKS[0]} colors={GREEN} at={[0, height + 0.06, back + deep / 2]} turn={[0, Math.PI / 2, 0]} seed={23} />
      <Brick geometry={gable} at={[0, height + 0.06, z + 0.02]} />
      <PlatformSign at={[0, height + 0.42, z + 0.08]} />
    </>
  );
}

/** The hall, with the track running in one end and out the other. `at` 0 on z is the middle of the track. */
export default function TrainStation() {
  return (
    <Group at={[0, 0, 1.417]}>
      {SIDES.map((z) => (
        <Group key={z}>
          <Group at={[0, 0, z * HALF]} turn={[0, z > 0 ? 0 : Math.PI, 0]}>
            <SideWall blind={z < 0} />
          </Group>
          <Box size={[WIDTH - 0.3, 0.28, 1.35]} at={[0, 0.14, z * 1.55]} color={PAVING[2]} />
          <Group at={[0, 0.28, z * 1.7]}>
            <Scatter geometry={block()} items={paving} roughness={0.7} />
          </Group>
          <Box size={[WIDTH - 0.3, 0.3, 0.2]} at={[0, 0.17, z * 0.97]} color={EDGING} radius={0.02} />
        </Group>
      ))}
      {SIDES.map((x) => (
        <Group key={x} at={[x * (WIDTH / 2), 0, 0]} turn={[0, (x * Math.PI) / 2, 0]}>
          <Brick geometry={end} />
          <Part geometry={surround(END.width, END.height, 0, 0.12)} at={[0, 0, THICK / 2 + 0.02]} color={SANDSTONE} />
          <Box size={[HALF * 2 + 0.3, 0.17, 0.42]} at={[0, WALL + 0.03, 0]} color={IRON} />
        </Group>
      ))}
      <GlassRoof />
      {SIDES.map((x) => (
        <Group key={x} at={[x * TOWER.x, 0, HALF]}>
          <Tower />
        </Group>
      ))}
      <Entrance />
    </Group>
  );
}
