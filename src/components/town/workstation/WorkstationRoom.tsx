import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { MathUtils, type Group as ThreeGroup } from 'three';
import { SKILL_ICON_PATHS } from '../../../data/skill-icons';
import { GuineaPig, type Resident } from '../models/GuineaPigs';
import { Ball, Box, Group, Rod, type Vec3 } from '../models/kit';
import { TRIM, WOOD } from '../models/parts';
import { useMoving } from '../moving';
import Exhibit from '../room/Exhibit';
import LookAround from '../room/LookAround';
import RoomCanvas from '../room/RoomCanvas';
import Shell from '../room/Shell';
import type { Selection } from '../room/items';
import { reading } from '../room/reading';
import { badge } from '../room/textures';
import ProjectModel from './ProjectModels';
import { BENCH, BOARD, SHELF, type Board, type Stand, type Tag } from './benches';

const NAVY = '#2c4a63';
const YELLOW = '#efb73e';
const STEEL = '#8d9ba3';

const COLORS = {
  background: '#1f2d3a',
  wall: '#8fbfdb',
  sides: '#a5cde3',
  ceiling: '#e6f1f5',
  skirting: '#fff3dc',
  beams: '#fff3dc',
  planks: ['#d9aa74', '#cf9e68', '#e2b680'],
} as const;

/** Fronts of the bench and the shelf, where the nameplates sit. */
const BENCH_FRONT = -1.66;
const SHELF_FRONT = -2.36;

/** Where each board hangs: beside the bench, in reading order from the top left. */
const HOOKS: readonly Vec3[] = [
  [-4.1, 3.55, -3.12],
  [-4.1, 1.5, -3.12],
  [4.1, 3.55, -3.12],
  [4.1, 1.5, -3.12],
];
/** The bench stands low, behind an open card. The shelf and the boards are already above it. */
const DIP = { bench: { wide: 0.1, narrow: 0.18 }, above: { wide: 0, narrow: 0.02 } };
const ENAMEL = ['#2b6c98', '#2f8060', '#b9492f', '#74509a'];

interface Props extends Selection {
  stands: Stand[];
  boards: Board[];
}

function ProjectStand({ stand, ...props }: Selection & { stand: Stand }) {
  const { project, at, headline, scale } = stand;
  return (
    <Exhibit
      id={project.id}
      name={project.name}
      at={at}
      scale={scale}
      // Forward too, clear of the lamps.
      lift={[0, 0.42, 0.75]}
      plate={{
        size: headline ? [1.66, 0.3] : [1.22, 0.23],
        at: [0, headline ? -0.2 : -0.14, (headline ? BENCH_FRONT : SHELF_FRONT) - at[2]],
        fill: headline ? YELLOW : '#fff3dc',
        ink: '#23384a',
        frame: NAVY,
      }}
      {...props}
    >
      <ProjectModel id={project.id} />
    </Exhibit>
  );
}

function SkillTag({ tag: { skill, at, size }, color, lit }: { tag: Tag; color: string; lit: boolean }) {
  const face = useMemo(() => badge(SKILL_ICON_PATHS[skill.icon], skill.name, size, color, '#fffaf0'), [skill, size, color]);
  useEffect(() => () => face.dispose(), [face]);
  return (
    <group position={[at[0], at[1], 0.08]}>
      <Box size={[size[0], size[1], 0.05]} color={color} roughness={0.2} />
      <mesh position={[0, 0, 0.027]}>
        <planeGeometry args={[size[0] - 0.05, size[1] - 0.05]} />
        <meshStandardMaterial map={face} roughness={0.25} emissive="#ffffff" emissiveMap={face} emissiveIntensity={lit ? 0.6 : 0.12} />
      </mesh>
    </group>
  );
}

function SkillBoard({ board, at, color, ...props }: Selection & { board: Board; at: Vec3; color: string }) {
  const ref = useRef<ThreeGroup>(null);
  const moving = useMoving();
  const sign = useMemo(() => badge(null, board.group, [2, 0.26], '#fff3dc', '#23384a'), [board.group]);
  useEffect(() => () => sign.dispose(), [sign]);
  const open = props.open === board.id;
  const lit = open || props.focus === board.id;

  useFrame((_, delta) => {
    const out = open ? 0.6 : lit ? 0.12 : 0;
    ref.current!.position.z = moving ? MathUtils.damp(ref.current!.position.z, out, 10, delta) : out;
  });

  return (
    <Group at={at}>
      <group ref={ref} {...reading(board.id, props)}>
        <Box size={[BOARD.width + 0.16, BOARD.height + 0.5, 0.08]} color={WOOD} />
        <Box size={[BOARD.width + 0.04, BOARD.height + 0.38, 0.08]} at={[0, 0, 0.02]} color="#e8c795" />
        <mesh position={[0, BOARD.height / 2 + 0.05, 0.065]}>
          <planeGeometry args={[2, 0.26]} />
          <meshStandardMaterial map={sign} />
        </mesh>
        <group position={[0, -0.13, 0]}>
          {board.tags.map((tag) => (
            <SkillTag key={tag.skill.name} tag={tag} color={color} lit={lit} />
          ))}
        </group>
      </group>
    </Group>
  );
}

function Workbench({ lamps }: { lamps: number[] }) {
  return (
    <group>
      <Box size={[BENCH.width + 0.3, 0.16, 1.34]} at={[0, BENCH.top - 0.08, BENCH.z]} color="#c98a50" />
      <Box size={[BENCH.width + 0.1, 0.16, 1.1]} at={[0, 0.76, BENCH.z]} color={WOOD} />
      {[-2.6, -0.88, 0.88, 2.6].map((x) => (
        <Box key={x} size={[0.18, 0.74, 1]} at={[x, 0.37, BENCH.z]} color={WOOD} />
      ))}
      <Box size={[BENCH.width, 0.08, 0.95]} at={[0, 0.2, BENCH.z]} color="#b67a45" />
      {/* Drawers. */}
      {[-1.74, 1.74].map((x) =>
        [0.38, 0.6].map((y) => (
          <Group key={`${x}${y}`} at={[x, y - 0.03, -1.88]}>
            <Box size={[1.46, 0.19, 0.06]} color={y > 0.5 ? YELLOW : '#f7e3b0'} />
            <Box size={[0.3, 0.04, 0.05]} at={[0, 0.02, 0.05]} color={NAVY} />
          </Group>
        )),
      )}
      {['#d9583f', '#4f9a6b', '#3d7fae'].map((color, i) => (
        <Box key={color} size={[0.42, 0.34, 0.5]} at={[-0.5 + i * 0.5, 0.41, -2.15]} color={color} />
      ))}

      <Box size={[SHELF.width + 0.2, 0.12, 0.76]} at={[0, SHELF.top - 0.06, SHELF.z]} color="#c98a50" />
      {[-2.5, 0, 2.5].map((x) => (
        <Box key={x} size={[0.1, 0.3, 0.5]} at={[x, SHELF.top - 0.25, -2.92]} color={NAVY} />
      ))}
      {lamps.map((x) => (
        <Group key={x} at={[x, SHELF.top - 0.2, BENCH.z - 0.1]}>
          <Rod r={0.26} top={0.1} h={0.18} at={[0, -0.12, 0]} color={YELLOW} roughness={0.25} />
          <mesh position={[0, -0.2, 0]} scale={[0.13, 0.07, 0.13]}>
            <sphereGeometry />
            <meshBasicMaterial color="#fff3c4" />
          </mesh>
          <pointLight position={[0, -0.3, 0.75]} color="#ffdf9c" intensity={2.6} distance={3.2} />
        </Group>
      ))}
    </group>
  );
}

/** The sawtooth roof's windows, seen from below. */
function RoofWindows() {
  return (
    <group>
      {[-3.4, 0, 3.4].map((x) => (
        <Group key={x} at={[x, 5.15, -3.16]}>
          <Box size={[3.1, 1.02, 0.1]} color={TRIM} />
          <mesh position={[0, 0, 0.055]}>
            <planeGeometry args={[2.86, 0.8]} />
            <meshBasicMaterial color="#d3f1fb" />
          </mesh>
          {[-0.72, 0, 0.72].map((bar) => (
            <Box key={bar} size={[0.07, 0.84, 0.06]} at={[bar, 0, 0.07]} color={TRIM} />
          ))}
        </Group>
      ))}
    </group>
  );
}

/** The napper and its bed both point at the visitor, a little towards the middle of the room. */
const NAPPER_FACING = -Math.PI / 2 - 0.55;

function Floor() {
  return (
    <group>
      <Rod r={2} h={0.04} sides={48} at={[0, 0.02, 0.5]} color={YELLOW} />
      <Rod r={1.78} h={0.05} sides={48} at={[0, 0.025, 0.5]} color="#fff3dc" />
      <Rod r={1.6} h={0.06} sides={48} at={[0, 0.03, 0.5]} color="#4d8fb5" />

      {/* The low soldering table. */}
      <Group at={[-2.95, 0, -0.1]} turn={[0, 0.25, 0]}>
        <Box size={[1.7, 0.1, 0.95]} at={[0, 0.36, 0]} color="#c98a50" />
        {[-0.72, 0.72].map((x) => (
          <Box key={x} size={[0.12, 0.34, 0.8]} at={[x, 0.17, 0]} color={WOOD} />
        ))}
        <Box size={[0.42, 0.04, 0.32]} at={[0.38, 0.43, 0.2]} color="#2f8060" />
        {[[0.26, 0.12, '#2d333b'], [0.44, 0.26, '#efb73e'], [0.5, 0.12, '#d9583f']].map(([x, z, color]) => (
          <Box key={`${x}`} size={[0.09, 0.05, 0.08]} at={[Number(x), 0.47, Number(z)]} color={String(color)} />
        ))}
        {/* The iron, resting with its tip on the board. */}
        <Group at={[0.22, 0.56, 0.26]} turn={[0, 0, 0.9]}>
          <Rod r={0.035} h={0.2} at={[0, 0.12, 0]} color="#d9583f" />
          <Rod r={0.012} top={0.02} h={0.14} at={[0, -0.05, 0]} color={STEEL} />
          <mesh position={[0, -0.12, 0]} scale={0.022}>
            <sphereGeometry />
            <meshBasicMaterial color="#ffb04a" />
          </mesh>
        </Group>
        <Rod r={0.09} h={0.09} at={[0.68, 0.455, -0.2]} color={STEEL} roughness={0.2} />
      </Group>

      {/* A crate made into a bed. */}
      <Group at={[2.95, 0, 0]} turn={[0, NAPPER_FACING, 0]}>
        <Box size={[1.3, 0.3, 0.95]} at={[0, 0.16, 0]} color="#c98a50" />
        <Box size={[1.16, 0.2, 0.82]} at={[0, 0.3, 0]} color="#d9583f" radius={0.09} />
      </Group>

      {/* A toolbox and timber. */}
      <Group at={[4.35, 0, -1.6]} turn={[0, -0.5, 0]}>
        <Box size={[0.8, 0.34, 0.4]} at={[0, 0.18, 0]} color="#d9583f" />
        <Box size={[0.82, 0.07, 0.42]} at={[0, 0.35, 0]} color={YELLOW} />
        <Rod r={0.03} h={0.5} at={[0, 0.5, 0]} turn={[0, 0, Math.PI / 2]} color={STEEL} />
      </Group>
      {[0, 1, 2].map((i) => (
        <Box key={i} size={[0.18, 0.1, 1.5]} at={[-4.6 + i * 0.22, 0.06 + (i === 1 ? 0.1 : 0), -1.7]} turn={[0, 0.12, 0]} color={['#d9aa74', '#c98a50', '#e2b680'][i]} />
      ))}
      <Ball r={0.09} at={[1.75, 0.13, 1.1]} color="#d9583f" />
    </group>
  );
}

const MAKERS: readonly Resident[] = [
  { coat: 'red', scale: 0.46, from: [-3.05, 0.41, -0.05], to: [-3.05, 0.41, -0.05], rest: 9, pastime: 'munch' },
  { coat: 'golden-agouti', scale: 0.46, from: [2.95, 0.38, 0], to: [2.95, 0.38, 0], rest: 9, pastime: 'nap', facing: NAPPER_FACING },
  { coat: 'chocolate-dutch', scale: 0.5, from: [-1.2, 0.06, 0.7], to: [1.2, 0.06, 0.4], rest: 4, pastime: 'idle' },
];

function Room({ stands, boards, ...selection }: Props) {
  const stand = stands.find(({ project }) => project.id === selection.open);
  const gaze = stand?.at ?? HOOKS[boards.findIndex(({ id }) => id === selection.open)];
  return (
    <>
      <Shell {...COLORS} />
      <LookAround gaze={gaze} dip={stand?.headline ? DIP.bench : DIP.above} />
      <RoofWindows />
      <Workbench lamps={stands.filter(({ headline }) => headline).map(({ at }) => at[0])} />
      <Floor />
      {stands.map((each) => (
        <ProjectStand key={each.project.id} stand={each} {...selection} />
      ))}
      {boards.map((board, i) => (
        <SkillBoard key={board.id} board={board} at={HOOKS[i]} color={ENAMEL[i]} {...selection} />
      ))}
      {MAKERS.map((resident, i) => (
        <GuineaPig key={resident.coat} resident={resident} seed={i + 1} />
      ))}
    </>
  );
}

export default function WorkstationRoom({ onLost, ...props }: Props & { onLost(): void }) {
  return (
    <RoomCanvas place="workstation" onLost={onLost} onOpen={props.onOpen}>
      <Room {...props} />
    </RoomCanvas>
  );
}
