import { useEffect, useMemo } from 'react';
import { CanvasTexture, Path, SRGBColorSpace } from 'three';
import Bulbs from '../models/Bulbs';
import Cloth from '../models/Cloth';
import { Fire } from '../models/Fire';
import { GuineaPig, type Resident } from '../models/GuineaPigs';
import { Ball, Box, Group, Part, Rod, Scatter, arch, extruded, roundedBox, type Placement, type Vec3 } from '../models/kit';
import { TRIM, WOOD } from '../models/parts';
import Exhibit from '../room/Exhibit';
import LookAround from '../room/LookAround';
import RoomCanvas from '../room/RoomCanvas';
import Shell from '../room/Shell';
import type { Selection } from '../room/items';
import { badge, twoLines } from '../room/textures';
import DishModel, { Nest } from './DishModels';
import type { Dish, Table } from './dishes';

const RED = '#c0473a';
const OLIVE = '#66803f';
const INK = '#4a2a1c';
const COPPER = '#d9794a';
const STEEL = '#8d9ba3';
const DARK_WOOD = '#6a3f26';

const COLORS = {
  background: '#3a2015',
  wall: '#f2d9ae',
  sides: '#f0cd9c',
  ceiling: '#fbeccb',
  skirting: OLIVE,
  beams: DARK_WOOD,
  planks: ['#c9704a', '#bd6440', '#d47d55'],
} as const;

/** How each course is dressed, and how a dish moves clear of the card when it is opened. */
interface Setting {
  check: string;
  lift: Vec3;
  dip: { wide: number; narrow: number };
}
const SETTINGS: Record<string, Setting> = {
  kitchen: { check: RED, lift: [0, 0.3, 0.6], dip: { wide: 0.06, narrow: 0.16 } },
  'fresh-air': { check: OLIVE, lift: [0, 0.4, 0.3], dip: { wide: 0.12, narrow: 0.24 } },
  'quiet-table': { check: '#3f7fa0', lift: [0, 0.4, 0.3], dip: { wide: 0.12, narrow: 0.24 } },
};
const TROLLEY: Setting = { check: OLIVE, lift: [0, 0.5, 0], dip: { wide: 0.16, narrow: 0.3 } };

function ServedDish({ dish, table, lift, ...props }: Selection & { dish: Dish; table: Table; lift: Vec3 }) {
  const { interest, at, scale, raised } = dish;
  const width = Math.min(1.3, (table.width / table.dishes.length) * 0.94);
  return (
    <Exhibit
      id={interest.id}
      name={twoLines(interest.name)}
      at={at}
      scale={scale}
      lift={lift}
      plate={{
        size: [width, 0.23],
        at: [0, -raised - 0.14, table.depth / 2 + 0.05 - at[2]],
        fill: '#fffaf0',
        ink: INK,
        frame: '#e0a93b',
      }}
      base={<Rod r={0.76 * scale} top={0.8 * scale} h={0.04} sides={48} at={[0, 0.02, 0]} color="#fffaf0" roughness={0.2} />}
      {...props}
    >
      <Group at={[0, 0.045, 0]}>
        <DishModel id={interest.id} />
      </Group>
    </Exhibit>
  );
}

function CourseTable({ table, ...selection }: Selection & { table: Table }) {
  const { id, label, at, turn, width, depth, top, dishes } = table;
  const { check, lift } = SETTINGS[id] ?? TROLLEY;
  const kitchen = id === 'kitchen';
  const sign = useMemo(() => badge(null, label, [1.5, 0.24], kitchen ? RED : OLIVE, '#fff8e6'), [label, kitchen]);
  useEffect(() => () => sign.dispose(), [sign]);

  return (
    <Group at={at} turn={[0, turn, 0]}>
      {kitchen ? (
        <Counter width={width} depth={depth} top={top} />
      ) : (
        <>
          <Cloth size={[width, depth]} drop={Math.min(0.52, top - 0.1)} at={[0, top, 0]} color={check} />
          {[-1, 1].flatMap((x) =>
            [-1, 1].map((z) => (
              <Box key={`${x}${z}`} size={[0.12, top - 0.05, 0.12]} at={[x * (width / 2 - 0.12), (top - 0.05) / 2, z * (depth / 2 - 0.12)]} color={DARK_WOOD} />
            )),
          )}
        </>
      )}
      <Group at={kitchen ? [0, 4.02, -0.95] : [0, Math.max(0.11, top - 0.42), depth / 2 + 0.03]} scale={kitchen ? 1.45 : 1}>
        <Box size={[1.56, 0.29, 0.04]} color="#e0a93b" />
        <mesh position={[0, 0, 0.022]}>
          <planeGeometry args={[1.5, 0.24]} />
          <meshStandardMaterial map={sign} />
        </mesh>
      </Group>
      {dishes.map((dish) => (
        <Group key={dish.interest.id}>
          {dish.raised > 0 && <Box size={[1.05 * dish.scale, dish.raised, 0.7]} at={[dish.at[0], top + dish.raised / 2, dish.at[2]]} color="#c98a50" />}
          <ServedDish dish={dish} table={table} lift={lift} {...selection} />
        </Group>
      ))}
    </Group>
  );
}

const TILES = ['#fff3dc', '#f7e3c0', '#fbeccb'];

function Counter({ width, depth, top }: { width: number; depth: number; top: number }) {
  const tiles = useMemo<Placement[]>(() => {
    const columns = Math.round(width / 0.24);
    return Array.from({ length: columns * 4 }, (_, i) => {
      const [column, row] = [i % columns, Math.floor(i / columns)];
      return {
        at: [(column - (columns - 1) / 2) * (width / columns), 0.17 + row * 0.235, depth / 2 - 0.03],
        scale: [width / columns - 0.015, 0.22, 0.05],
        color: (row + column) % 4 === 0 ? '#e2735a' : TILES[(column * 5 + row * 3) % 3],
      };
    });
  }, [width, depth]);
  return (
    <group>
      <Box size={[width, top - 0.1, depth - 0.1]} at={[0, (top - 0.1) / 2, 0]} color="#d9b48a" />
      <Scatter geometry={roundedBox([1, 1, 1], 0.03)} items={tiles} roughness={0.25} />
      <Box size={[width + 0.24, 0.13, depth + 0.1]} at={[0, top - 0.065, 0]} color="#c98a50" />
    </group>
  );
}

const MOUTH = { half: 0.72, side: 0.42 };
const oven = extruded('oven', 0.5, (shape) => {
  shape.moveTo(-1.35, 0);
  shape.lineTo(1.35, 0);
  shape.lineTo(1.35, 2.25);
  shape.absarc(0, 2.25, 1.35, 0, Math.PI, false);
  shape.lineTo(-1.35, 0);
  const hole = new Path();
  hole.moveTo(-MOUTH.half, 1.4);
  hole.lineTo(MOUTH.half, 1.4);
  hole.lineTo(MOUTH.half, 1.4 + MOUTH.side);
  hole.absarc(0, 1.4 + MOUTH.side, MOUTH.half, 0, Math.PI, false);
  hole.lineTo(-MOUTH.half, 1.4);
  shape.holes.push(hole);
});
/** Bricks round the mouth, then in courses over the front. */
const BRICKS = ['#c9674a', '#b9573c', '#d67a59', '#c05f44'];
const bricks: Placement[] = [
  ...Array.from({ length: 13 }, (_, i): Placement => {
    const angle = (i / 12) * Math.PI;
    const r = MOUTH.half + 0.15;
    return { at: [Math.cos(angle) * r, 1.4 + MOUTH.side + Math.sin(angle) * r, 0.29], turn: [0, 0, angle], scale: [0.27, 0.185, 0.12], color: BRICKS[i % 2 ? 1 : 2] };
  }),
  ...[-1, 1].flatMap((side) => [1.5, 1.7].map((y): Placement => ({ at: [side * (MOUTH.half + 0.15), y, 0.29], scale: [0.27, 0.185, 0.12], color: BRICKS[y < 1.6 ? 1 : 2] }))),
  ...Array.from({ length: 11 * 9 }, (_, i): Placement => {
    const [column, row] = [i % 9, Math.floor(i / 9)];
    return { at: [(column - 4) * 0.31 + (row % 2) * 0.155 - 0.08, 1.32 + row * 0.215, 0.27], scale: [0.28, 0.18, 0.05], color: BRICKS[(column * 7 + row * 5) % 4] };
  }).filter(({ at: [x, y] }) => {
    const outside = y > 2.25 ? Math.hypot(Math.abs(x) + 0.12, y - 2.25 + 0.06) < 1.35 : Math.abs(x) < 1.22;
    const spring = 1.4 + MOUTH.side;
    const clear = y > spring ? Math.hypot(x, y - spring) > MOUTH.half + 0.4 : Math.abs(x) > MOUTH.half + 0.42;
    return outside && clear;
  }),
];

function Oven() {
  return (
    <Group at={[0, 0, -2.9]}>
      <Part geometry={oven} color="#e8a882" />
      <Scatter geometry={roundedBox([1, 1, 1], 0.12)} items={bricks} />
      <Box size={[1.6, 1.4, 0.05]} at={[0, 1.95, -0.22]} color="#3c1a12" />
      <Box size={[1.7, 0.1, 0.72]} at={[0, 1.38, 0.12]} color="#e5dbc8" />
      <Fire at={[-0.4, 1.45, -0.02]} scale={1.3} />
      <Fire at={[0.4, 1.45, -0.08]} scale={1.3} phase={2} />
      {/* A pizza going in. */}
      <Group at={[0.34, 1.47, 0.3]} turn={[0.22, 0, 0]}>
        <Rod r={0.29} h={0.05} sides={36} color="#e0a35a" />
        <Rod r={0.24} h={0.06} sides={36} color="#ffd86b" />
        {[[-0.1, 0.05], [0.1, 0.1], [0.02, -0.12], [0.13, -0.05]].map(([x, z]) => (
          <Rod key={`${x}${z}`} r={0.05} h={0.07} at={[x, 0, z]} color="#d8402f" />
        ))}
      </Group>
      <pointLight position={[0, 1.95, 0.75]} color="#ff9a4a" intensity={5} distance={5} />
    </Group>
  );
}

function Pan({ x, r, y }: { x: number; r: number; y: number }) {
  return (
    <Group at={[x, y - 0.34 - r, 0]}>
      <Rod r={r} h={0.09} sides={32} turn={[Math.PI / 2, 0, 0]} color={COPPER} roughness={0.15} />
      <Rod r={r * 0.86} h={0.1} sides={32} turn={[Math.PI / 2, 0, 0]} color="#c2643a" roughness={0.2} />
      <Box size={[0.05, 0.3, 0.035]} at={[0, r + 0.14, 0]} color={STEEL} />
    </Group>
  );
}

/** Pans and strings of garlic and peppers, either side of the oven. */
function Rail({ side }: { side: number }) {
  return (
    <Group at={[side * 1.98, 0, -3.02]}>
      <Rod r={0.03} h={1.15} at={[0, 3.3, 0]} turn={[0, 0, Math.PI / 2]} color={STEEL} />
      <Pan x={-0.33} r={0.2} y={3.3} />
      <Pan x={0.1} r={0.15} y={3.3} />
      {[0, 1, 2, 3, 4].map((i) => (
        <Ball key={i} r={0.075} scale={side < 0 ? [1, 0.9, 1] : [0.7, 1.4, 0.7]} at={[0.42 + (i % 2) * 0.07, 3.16 - i * 0.12, 0.03]} color={side < 0 ? '#fff6e2' : '#d8402f'} roughness={0.3} />
      ))}
      <Box size={[1.2, 0.08, 0.34]} at={[0, 1.95, 0]} color={WOOD} />
      {(side < 0 ? ['#8fae3f', '#d8402f', '#e0b03f'] : ['#e0a93b', '#66803f', '#c0473a']).map((color, i) => (
        <Group key={color} at={[-0.38 + i * 0.36, 2, 0]}>
          <Rod r={0.1} h={0.3} at={[0, 0.15, 0]} color={color} roughness={0.15} />
          <Rod r={0.1} top={0.04} h={0.09} at={[0, 0.34, 0]} color={color} roughness={0.15} />
          <Rod r={0.04} h={0.1} at={[0, 0.42, 0]} color="#c98a50" />
        </Group>
      ))}
    </Group>
  );
}

const pane = arch(1.9, 2, 0.04);

function SeaWindow() {
  return (
    <Group at={[-3.95, 2.35, -3.18]}>
      <Part geometry={arch(2.2, 2.2, 0.1)} at={[0, -0.05, 0]} color={TRIM} />
      <mesh geometry={pane} position={[0, 0, 0.05]}>
        <meshBasicMaterial color="#ffdca6" />
      </mesh>
      <mesh position={[0, 0.37, 0.122]}>
        <planeGeometry args={[1.86, 0.74]} />
        <meshBasicMaterial color="#5fb4cf" />
      </mesh>
      {[[-0.5, 0.56, 0.5], [0.42, 0.4, 0.62], [-0.2, 0.22, 0.7], [0.55, 0.14, 0.4]].map(([x, y, w]) => (
        <mesh key={x} position={[x, y, 0.126]}>
          <planeGeometry args={[w, 0.03]} />
          <meshBasicMaterial color="#ffeec9" />
        </mesh>
      ))}
      <mesh position={[0.45, 1.12, 0.123]}>
        <circleGeometry args={[0.2, 32]} />
        <meshBasicMaterial color="#fff6d8" />
      </mesh>
      <Group at={[-0.42, 0.7, 0.135]}>
        <Part geometry={extruded('sail', 0.01, (shape) => { shape.moveTo(0, 0); shape.lineTo(0.3, 0); shape.lineTo(0, 0.46); shape.lineTo(0, 0); })} at={[0.02, 0.06, 0]} color="#fffaf0" />
        <Box size={[0.46, 0.09, 0.03]} at={[0.04, 0, 0]} color={RED} />
      </Group>
      <Box size={[0.07, 1.96, 0.05]} at={[0, 0.98, 0.17]} color={TRIM} />
      <Box size={[1.9, 0.07, 0.05]} at={[0, 1, 0.17]} color={TRIM} />
      <Box size={[2.4, 0.12, 0.34]} at={[0, -0.06, 0.12]} color={WOOD} />
      {[-0.7, 0, 0.7].map((x, i) => (
        <Group key={x} at={[x, 0, 0.2]}>
          <Rod r={0.09} top={0.13} h={0.18} at={[0, 0.09, 0]} color="#c96f45" />
          <Ball r={0.16} at={[0, 0.26, 0]} color={['#5fae4e', '#7cc25a', '#4f8a5b'][i]} />
          <Ball r={0.1} at={[0.1, 0.33, 0.04]} color={['#5fae4e', '#7cc25a', '#4f8a5b'][i]} />
        </Group>
      ))}
    </Group>
  );
}

/** Every course and dish, chalked up so they can be read without a click. */
function drawMenu(tables: readonly Table[], width: number, height: number) {
  const canvas = document.createElement('canvas');
  const scale = 420;
  canvas.width = width * scale;
  canvas.height = height * scale;
  const context = canvas.getContext('2d')!;
  context.fillStyle = '#2f3b38';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  const lines = tables.flatMap(({ label, dishes }) => [
    { text: label, heading: true },
    ...dishes.map(({ interest }) => ({ text: interest.name, heading: false })),
  ]);
  const size = (heading: boolean) => (heading ? 1.45 : 1);
  const row = (canvas.height * 0.94) / lines.reduce((sum, { heading }) => sum + size(heading), 0);
  let y = canvas.height * 0.03;
  for (const { text, heading } of lines) {
    y += (row * size(heading)) / 2;
    context.fillStyle = heading ? '#ffd25e' : '#fffaf0';
    context.font = heading ? `700 ${row * 0.92}px Georgia, serif` : `600 ${row * 0.8}px "Avenir Next", "Segoe UI", system-ui, sans-serif`;
    context.fillText(text, canvas.width / 2, y + (heading ? row * 0.14 : 0), canvas.width * 0.92);
    y += (row * size(heading)) / 2;
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

function Chalkboard({ tables }: { tables: Table[] }) {
  const [width, height] = [2.15, 2.25];
  const menu = useMemo(() => drawMenu(tables, width, height), [tables, width, height]);
  useEffect(() => () => menu.dispose(), [menu]);
  return (
    <Group at={[3.95, 3.45, -3.12]}>
      <Box size={[width + 0.24, height + 0.24, 0.1]} color={WOOD} />
      <mesh position={[0, 0, 0.056]}>
        <planeGeometry args={[width, height]} />
        <meshStandardMaterial map={menu} emissive="#ffffff" emissiveMap={menu} emissiveIntensity={0.25} roughness={0.8} />
      </mesh>
      <Box size={[width * 0.7, 0.06, 0.16]} at={[0, -height / 2 - 0.1, 0.1]} color={WOOD} />
      {['#fffaf0', '#ffd25e'].map((color, i) => (
        <Rod key={color} r={0.022} h={0.16} at={[-0.2 + i * 0.3, -height / 2 - 0.05, 0.12]} turn={[0, 0, Math.PI / 2]} color={color} />
      ))}
    </Group>
  );
}

const COOK: Resident = { coat: 'cream', scale: 0.3, from: [0, 1.27, -1.9], to: [0, 1.27, -1.9], rest: 9, pastime: 'idle', facing: -Math.PI / 2 };
const DINERS: readonly Resident[] = [
  { coat: 'golden-agouti', scale: 0.42, from: [-1.12, 0, 0.55], to: [-1.12, 0, 0.55], rest: 9, pastime: 'idle', facing: -0.3 },
  { coat: 'black-dutch', scale: 0.42, from: [1.12, 0, 0.55], to: [1.12, 0, 0.55], rest: 9, pastime: 'munch', facing: -Math.PI + 0.3 },
];

/** The chef, and two guests sharing a plate of spaghetti by candlelight. */
function Guests() {
  return (
    <group>
      <GuineaPig resident={COOK} seed={1} />
      <Group at={[0, 1.7, -1.72]} turn={[0.12, 0, 0]}>
        <Rod r={0.13} h={0.12} at={[0, 0.05, 0]} color="#fffaf0" />
        <Ball r={0.17} scale={[1, 0.62, 1]} at={[0, 0.17, 0]} color="#fffaf0" />
        <Ball r={0.1} at={[-0.1, 0.18, 0.05]} color="#fffaf0" />
        <Ball r={0.1} at={[0.09, 0.2, 0.05]} color="#fffaf0" />
      </Group>
      {DINERS.map((resident, i) => (
        <GuineaPig key={resident.coat} resident={resident} seed={i + 2} />
      ))}
      <Group at={[0, 0, 0.45]}>
        <Cloth size={[0.95, 0.8]} drop={0.2} at={[0, 0.3, 0]} color={RED} />
        <Rod r={0.12} h={0.3} at={[0, 0.15, 0]} color={DARK_WOOD} />
        <Group at={[0, 0.32, 0.08]} scale={0.6}>
          <Rod r={0.56} top={0.6} h={0.05} sides={48} at={[0, 0.025, 0]} color="#fffaf0" roughness={0.2} />
          <Nest />
        </Group>
        <Rod r={0.09} top={0.05} h={0.2} at={[0, 0.42, -0.27]} color={OLIVE} roughness={0.15} />
        <Rod r={0.03} h={0.22} at={[0, 0.62, -0.27]} color="#fffaf0" />
        <Ball r={0.035} scale={[1, 1.8, 1]} at={[0, 0.78, -0.27]} color="#ffb43c" />
      </Group>
    </group>
  );
}

const ROPE: readonly [Vec3, Vec3] = [[-5.4, 5, -2.5], [5.4, 5, -2.5]];

function Furnishings() {
  return (
    <group>
      <Oven />
      <Rail side={-1} />
      <Rail side={1} />
      <SeaWindow />
      <Bulbs from={ROPE[0]} to={ROPE[1]} sag={0.65} count={19} size={0.085} />
      {[-2.6, 2.6].map((x) => (
        <pointLight key={x} position={[x, 3.6, 1]} color="#ffd38a" intensity={6} distance={8} />
      ))}
      <pointLight position={[0, 3.2, 0]} color="#ffe2ae" intensity={5} distance={5} />
    </group>
  );
}

function Room({ tables, ...selection }: Selection & { tables: Table[] }) {
  const table = tables.find(({ dishes }) => dishes.some(({ interest }) => interest.id === selection.open));
  const gaze = table?.dishes.find(({ interest }) => interest.id === selection.open)?.gaze;
  return (
    <>
      <Shell {...COLORS} />
      <LookAround gaze={gaze} dip={table && (SETTINGS[table.id] ?? TROLLEY).dip} />
      <Furnishings />
      <Chalkboard tables={tables} />
      {tables.map((each) => (
        <CourseTable key={each.id} table={each} {...selection} />
      ))}
      <Guests />
    </>
  );
}

export default function RestaurantRoom({ onLost, ...props }: Selection & { tables: Table[]; onLost(): void }) {
  return (
    <RoomCanvas place="restaurant" onLost={onLost} onOpen={props.onOpen}>
      <Room {...props} />
    </RoomCanvas>
  );
}
