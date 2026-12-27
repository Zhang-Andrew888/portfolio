import { DoubleSide, Path, PlaneGeometry, type BufferGeometry } from 'three';
import projects from '../../../data/projects.json';
import ProjectModel from '../workstation/ProjectModels';
import { Ball, Box, Group, Part, Rod, Scatter, extruded, roundedBox, tube, type Placement, type Vec3 } from './kit';
import { Door, TRIM, WOOD } from './parts';

const WALL = '#8fb8d8';
const STONE = '#d9cdb8';
const ROOF = '#3f6f8f';
const METAL = '#38505a';
const YELLOW = '#e0a93b';

const RISE = 1.15;
const HALF = 0.9;
const SLOPE = Math.atan2(RISE, HALF * 2);
const RUN = Math.hypot(RISE, HALF * 2) + 0.12;

const seams: Placement[] = Array.from({ length: 12 }, (_, i) => ({
  at: [0, 0.06, -1.65 + i * 0.3],
  scale: [RUN, 0.06, 0.05],
  color: '#5b8dac',
}));

/** One tooth of the roof: a metal slope up to a tall window that faces +x. */
function Tooth({ x }: { x: number }) {
  return (
    <Group at={[x, 2.74, 0]}>
      <Part
        geometry={extruded('tooth', 2.98, (shape) => {
          shape.moveTo(-HALF, 0);
          shape.lineTo(HALF, 0);
          shape.lineTo(HALF, RISE);
          shape.lineTo(-HALF, 0);
        })}
        color={WALL}
      />
      <Group at={[0, RISE / 2 + 0.04, 0]} turn={[0, 0, SLOPE]}>
        <Box size={[RUN, 0.08, 3.4]} color={ROOF} radius={0.03} />
        <Scatter geometry={roundedBox([1, 1, 1], 0.2)} items={seams} />
      </Group>
      <Group at={[HALF, RISE / 2 - 0.02, 0]}>
        <Box size={[0.08, 0.98, 2.96]} color={TRIM} />
        <mesh geometry={roundedBox([0.08, 0.78, 2.72])} position={[0.02, 0, 0]}>
          <meshBasicMaterial color="#b9e6f7" />
        </mesh>
        {[-0.68, 0, 0.68].map((z) => (
          <Box key={z} size={[0.05, 0.8, 0.06]} at={[0.06, 0, z]} color={TRIM} />
        ))}
      </Group>
      {/* A round louvre in the tall end of the gable. */}
      <Rod r={0.17} h={0.06} at={[0.52, 0.4, 1.5]} turn={[Math.PI / 2, 0, 0]} color={TRIM} />
      <Rod r={0.12} h={0.06} at={[0.52, 0.4, 1.52]} turn={[Math.PI / 2, 0, 0]} color={METAL} />
    </Group>
  );
}

const gear = extruded('gear', 0.1, (shape) => {
  const teeth = 9;
  Array.from({ length: teeth * 4 }, (_, i) => {
    const angle = ((i - 0.5) / (teeth * 4)) * Math.PI * 2;
    const radius = i % 4 < 2 ? 0.42 : 0.32;
    const [x, y] = [Math.cos(angle) * radius, Math.sin(angle) * radius];
    if (i) shape.lineTo(x, y);
    else shape.moveTo(x, y);
  });
  shape.closePath();
  shape.holes.push(new Path().absarc(0, 0, 0.13, 0, Math.PI * 2, true));
});

const jaw = extruded('jaw', 0.05, (shape) => {
  shape.absarc(0, 0, 0.15, Math.PI * 0.72, Math.PI * 2.28, false);
  shape.lineTo(0.05, 0);
  shape.lineTo(-0.05, 0);
});

/** A gear and wrench over the door: the workstation's sign, with no words needed. */
function GearEmblem({ at }: { at: Vec3 }) {
  return (
    <Group at={at}>
      <Part geometry={gear} color={YELLOW} roughness={0.25} />
      <Group at={[0, 0, 0.13]} turn={[0, 0, -0.75]}>
        <Box size={[0.1, 0.72, 0.06]} color="#eef3f4" roughness={0.2} />
        <Part geometry={jaw} at={[0, 0.42, 0]} color="#eef3f4" roughness={0.2} />
        <Part geometry={jaw} at={[0, -0.42, 0]} turn={[0, 0, Math.PI]} color="#eef3f4" roughness={0.2} />
      </Group>
    </Group>
  );
}

const headline = projects.filter((project) => project.headline);
const others = projects.filter((project) => !project.headline);

/** The bay window, with the workbench and its models inside. */
function ShopWindow({ at }: { at: Vec3 }) {
  const width = 3.1;
  const height = 1.78;
  return (
    <Group at={at}>
      <Box size={[width + 0.16, 0.42, 0.86]} at={[0, -0.21, 0.4]} color={STONE} />
      <Box size={[width + 0.24, 0.1, 0.96]} at={[0, 0.02, 0.42]} color={TRIM} />
      <Box size={[width, height, 0.06]} at={[0, height / 2, 0.02]} color="#f3cf8c" />
      <Box size={[width - 0.1, 0.05, 0.3]} at={[0, 1.02, 0.18]} color={WOOD} />
      {headline.map(({ id }, i) => (
        <Group key={id} at={[(i - (headline.length - 1) / 2) * (2.8 / headline.length), 0.07, 0.42]} scale={Math.min(0.62, 1.9 / headline.length)}>
          <ProjectModel id={id} />
        </Group>
      ))}
      {others.map(({ id }, i) => (
        <Group key={id} at={[(i - (others.length - 1) / 2) * (2.8 / others.length), 1.05, 0.2]} scale={Math.min(0.4, 1.6 / others.length)}>
          <ProjectModel id={id} />
        </Group>
      ))}
      {[-1, 1].map((side) => (
        <Box key={side} size={[0.1, height, 0.1]} at={[(side * width) / 2, height / 2, 0.76]} color={TRIM} />
      ))}
      {[-width / 6, width / 6].map((x) => (
        <Box key={x} size={[0.045, height, 0.05]} at={[x, height / 2, 0.78]} color={TRIM} />
      ))}
      <Box size={[width + 0.24, 0.12, 0.96]} at={[0, height + 0.02, 0.42]} color={TRIM} />
      <Box size={[width + 0.34, 0.08, 1.06]} at={[0, height + 0.12, 0.44]} turn={[0.1, 0, 0]} color={ROOF} />
    </Group>
  );
}

const BOAT = { length: 1.05, beam: 0.42, depth: 0.42 };

/** A point on the hull: `x` from stern to bow, and `v` from the keel (0) up to the rim (1). */
function hullPoint(x: number, v: number, side: number): Vec3 {
  const taper = 1 - Math.abs(x) ** 2.6;
  const rise = 0.13 * x * x;
  return [x * (BOAT.length - 0.12 * (1 - v)), rise + BOAT.depth * v ** 1.6 * (1 - rise), side * BOAT.beam * taper * Math.sin((v * Math.PI) / 2) ** 0.8];
}

const PLANKS = 4;

/** One plank, bent along the hull. */
function plank(row: number, side: number): BufferGeometry {
  const geometry = new PlaneGeometry(1, 1, 28, 3);
  const position = geometry.attributes.position;
  for (let i = 0; i < position.count; i += 1) {
    const v = (row + 0.04 + (position.getY(i) + 0.5) * 0.92) / PLANKS;
    position.setXYZ(i, ...hullPoint(position.getX(i) * 2, v, side));
  }
  geometry.computeVertexNormals();
  return geometry;
}

// The near side still misses its two upper planks.
const planks = [-1, 1].flatMap((side) =>
  Array.from({ length: side > 0 ? 2 : PLANKS }, (_, row) => ({ geometry: plank(row, side), color: row === 3 ? '#e2735a' : ['#d9a566', '#e6b87b'][row % 2] })),
);

const along = (points: Vec3[], radius: number) => tube(points, radius, 24, 8);

const timbers = [
  // The keel, then the rims, then the ribs.
  along([[-1.02, 0.5, 0], [-0.97, 0.22, 0], [-0.7, 0.04, 0], [0, -0.02, 0], [0.7, 0.04, 0], [0.97, 0.22, 0], [1.02, 0.5, 0]], 0.035),
  ...[-1, 1].map((side) => along(Array.from({ length: 13 }, (_, i) => hullPoint(-1 + i / 6, 1, side)), 0.032)),
  ...[-0.66, -0.33, 0, 0.33, 0.66].flatMap((x) => [-1, 1].map((side) => along([0.05, 0.3, 0.55, 0.8, 1].map((v) => hullPoint(x, v, side)), 0.024))),
];

/** A small rowing boat on trestles, still being built. */
function Boat({ at, turn }: { at: Vec3; turn: number }) {
  return (
    <Group at={at} turn={[0, turn, 0]}>
      {[-0.52, 0.52].map((x) => (
        <Group key={x} at={[x, 0, 0]}>
          <Box size={[0.13, 0.09, 0.8]} at={[0, 0.3, 0]} color={WOOD} />
          {[-0.28, 0.28].map((z) => (
            <Box key={z} size={[0.1, 0.32, 0.09]} at={[0, 0.15, z]} turn={[-z * 0.7, 0, 0]} color={WOOD} />
          ))}
        </Group>
      ))}
      <Group at={[0, 0.36, 0]} scale={1.15}>
        {planks.map(({ geometry, color }, i) => (
          <mesh key={i} geometry={geometry} castShadow receiveShadow>
            <meshStandardMaterial color={color} side={DoubleSide} roughness={0.45} />
          </mesh>
        ))}
        {timbers.map((geometry, i) => (
          <Part key={i} geometry={geometry} color="#a9683a" />
        ))}
        {[-0.42, 0.3].map((x) => (
          <Box key={x} size={[0.2, 0.045, 0.66]} at={[x, 0.3, 0]} color="#c98a50" />
        ))}
      </Group>
    </Group>
  );
}

function Yard() {
  return (
    <group>
      {/* Workbench with a laptop. */}
      <Group at={[-3.35, 0, 2.05]} turn={[0, 0.2, 0]}>
        <Box size={[1.35, 0.12, 0.72]} at={[0, 0.72, 0]} color="#c98a50" />
        <Box size={[1.15, 0.07, 0.55]} at={[0, 0.24, 0]} color={WOOD} />
        {[-0.56, 0.56].map((x) => (
          <Box key={x} size={[0.11, 0.7, 0.6]} at={[x, 0.35, 0]} color={WOOD} />
        ))}
        <Box size={[0.52, 0.04, 0.34]} at={[-0.22, 0.8, 0.05]} color="#c9d3d6" roughness={0.2} />
        <Group at={[-0.22, 0.98, -0.14]} turn={[-0.25, 0, 0]}>
          <Box size={[0.52, 0.36, 0.03]} color="#c9d3d6" roughness={0.2} />
          <Box size={[0.46, 0.3, 0.02]} at={[0, 0, 0.012]} color="#24384a" roughness={0.12} />
          {['#7fe0a0', '#ffd25e', '#7fd0ff'].map((color, i) => (
            <Box key={color} size={[0.26 - (i % 2) * 0.08, 0.03, 0.02]} at={[-0.06, 0.08 - i * 0.075, 0.02]} color={color} />
          ))}
        </Group>
        <Rod r={0.07} h={0.13} at={[0.42, 0.84, 0.1]} color="#f2667a" />
        <Box size={[0.4, 0.26, 0.34]} at={[0.24, 0.4, 0.05]} color="#4f8a5b" />
      </Group>

      {/* Toolbox. */}
      <Group at={[-1.95, 0, 2.95]} turn={[0, 0.35, 0]}>
        <Box size={[0.56, 0.26, 0.3]} at={[0, 0.14, 0]} color="#c0473a" />
        <Box size={[0.58, 0.05, 0.32]} at={[0, 0.27, 0]} color={YELLOW} />
        <Rod r={0.025} h={0.36} at={[0, 0.4, 0]} turn={[0, 0, Math.PI / 2]} color={METAL} />
        {[-0.17, 0.17].map((x) => (
          <Rod key={x} r={0.02} h={0.14} at={[x, 0.34, 0]} color={METAL} />
        ))}
      </Group>

      {/* Cart of parts. */}
      <Group at={[-3.05, 0, 3.55]} turn={[0, 0.3, 0]}>
        <Box size={[0.95, 0.09, 0.55]} at={[0, 0.3, 0]} color="#2f7d78" />
        {[-1, 1].map((side) => (
          <Box key={side} size={[0.95, 0.2, 0.05]} at={[0, 0.42, side * 0.26]} color="#3a948e" />
        ))}
        <Part geometry={gear} at={[-0.2, 0.6, 0.04]} turn={[-0.3, 0.3, 0]} scale={0.62} color="#c9d3d6" roughness={0.2} />
        <Rod r={0.06} h={0.6} at={[0.2, 0.48, 0.08]} turn={[0, 0.3, 1.35]} color="#d98a62" />
        <Rod r={0.06} h={0.55} at={[0.18, 0.55, -0.1]} turn={[0, -0.2, 1.5]} color={YELLOW} />
        {[-0.3, 0.3].map((x) => (
          <Rod key={x} r={0.16} h={0.07} at={[x, 0.17, 0.32]} turn={[Math.PI / 2, 0, 0]} color={WOOD} />
        ))}
      </Group>

      <Boat at={[3.35, 0, 3.15]} turn={-0.45} />
    </group>
  );
}

export default function Workstation() {
  return (
    <group>
      <Box size={[5.7, 0.26, 3.3]} at={[0, 0.13, 0]} color={STONE} />
      <Box size={[5.4, 2.6, 3]} at={[0, 1.3, 0]} color={WALL} radius={0.12} />
      <Box size={[5.62, 0.2, 3.22]} at={[0, 2.65, 0]} color={TRIM} />
      {[-1, 1].flatMap((x) =>
        [-1, 1].map((z) => <Box key={`${x}${z}`} size={[0.26, 2.4, 0.26]} at={[x * 2.62, 1.36, z * 1.42]} color={TRIM} />),
      )}
      {[-HALF * 2, 0, HALF * 2].map((x) => (
        <Tooth key={x} x={x} />
      ))}

      <ShopWindow at={[-0.88, 0.42, 1.5]} />
      <Door at={[1.6, 0.06, 1.5]} color={YELLOW} width={0.9} height={1.5} />
      <Box size={[1.5, 0.12, 0.62]} at={[1.6, 0.06, 1.78]} color={STONE} />
      <GearEmblem at={[1.6, 2.2, 1.6]} />

      {/* Downpipe. */}
      <Rod r={0.055} h={2.3} at={[2.42, 1.4, 1.62]} color="#5b8dac" />
      <Box size={[0.2, 0.16, 0.18]} at={[2.42, 2.52, 1.62]} color="#5b8dac" />
      <Rod r={0.055} h={0.2} at={[2.42, 0.27, 1.68]} turn={[0.7, 0, 0]} color="#5b8dac" />

      {/* Air vent on the side. */}
      <Group at={[2.78, 1.5, -0.3]}>
        <Box size={[0.34, 0.34, 0.5]} color="#c9d3d6" />
        <Rod r={0.14} h={1.7} at={[0.06, 0.95, 0]} color="#c9d3d6" roughness={0.25} />
        <Rod r={0.24} top={0.05} h={0.18} at={[0.06, 1.92, 0]} color={METAL} />
      </Group>

      {/* Aerial. */}
      <Group at={[-2.3, 3.3, -1]}>
        <Rod r={0.045} h={2.2} at={[0, 0.8, 0]} color={METAL} />
        {[1.2, 1.6].map((y, i) => (
          <Box key={y} size={[0.95 - i * 0.25, 0.06, 0.06]} at={[0, y, 0]} color={METAL} />
        ))}
        <Ball r={0.13} at={[0, 1.95, 0]} color="#f2667a" roughness={0.2} />
      </Group>

      <Yard />
    </group>
  );
}
