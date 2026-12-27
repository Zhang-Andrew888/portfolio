import { useEffect, useMemo, useRef, type RefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import { MathUtils, type Group as ThreeGroup } from 'three';
import { CONTACT_ICON_PATHS } from '../../../data/contact-links';
import { Ball, Box, Group, Part, Rod, extruded, tube, type Vec3 } from '../models/kit';
import { Envelope, PAPER, RED, STRING } from '../models/Post';
import { useMoving } from '../moving';
import { stamp } from '../room/textures';

const KRAFT = '#cd9159';
const BRASS = '#eab944';
/** Edges for paper. */
const THIN = 0.004;
const TEAL = '#2f8f86';

/** Calls `pose` with how open something is, from 0 to 1. */
function useOpening(open: boolean, seconds: number, pose: (part: (from: number, to: number) => number) => void) {
  const progress = useRef(0);
  const moving = useMoving();
  useFrame((_, delta) => {
    const goal = open ? 1 : 0;
    const step = moving ? delta / seconds : 1;
    progress.current += MathUtils.clamp(goal - progress.current, -step, step);
    pose((from, to) => MathUtils.smoothstep(progress.current, from, to));
  });
}

function Stamp({ id, size, at, fill = TEAL }: { id: string; size: number; at: Vec3; fill?: string }) {
  const texture = useMemo(() => stamp(CONTACT_ICON_PATHS[id], fill, '#fffaf0'), [id, fill]);
  useEffect(() => () => texture.dispose(), [texture]);
  return (
    <mesh position={at}>
      <planeGeometry args={[size, size]} />
      <meshStandardMaterial map={texture} roughness={0.6} />
    </mesh>
  );
}

const [WIDE, HIGH] = [1.2, 0.8];
const FLAP = 0.46;
const flap = extruded('letter-flap', 0.03, (shape) => {
  shape.moveTo(-WIDE / 2 + 0.02, 0);
  shape.lineTo(WIDE / 2 - 0.02, 0);
  shape.lineTo(0.05, -FLAP);
  shape.quadraticCurveTo(0, -FLAP - 0.03, -0.05, -FLAP);
  shape.lineTo(-WIDE / 2 + 0.02, 0);
}, THIN);
const pocket = extruded('letter-pocket', 0.03, (shape) => {
  shape.moveTo(-WIDE / 2, 0);
  shape.lineTo(WIDE / 2, 0);
  shape.lineTo(WIDE / 2, HIGH);
  shape.lineTo(0, HIGH * 0.6);
  shape.lineTo(-WIDE / 2, HIGH);
  shape.lineTo(-WIDE / 2, 0);
}, THIN);
const heart = extruded('heart', 0.02, (shape) => {
  shape.moveTo(0, -0.09);
  shape.bezierCurveTo(-0.17, 0.03, -0.08, 0.13, 0, 0.05);
  shape.bezierCurveTo(0.08, 0.13, 0.17, 0.03, 0, -0.09);
}, THIN);
const crease = Math.atan2(HIGH * 0.46, WIDE / 2);
const creaseLength = Math.hypot(HIGH * 0.46, WIDE / 2);

/** An envelope whose flap opens to let a letter out. */
function Letter({ open }: { open: boolean }) {
  const lid = useRef<ThreeGroup>(null);
  const page = useRef<ThreeGroup>(null);
  useOpening(open, 1, (part) => {
    lid.current!.rotation.x = -Math.PI * part(0, 0.5);
    page.current!.position.y = part(0.4, 1) * 0.46;
  });
  return (
    <Group at={[0, 0.02, 0]} turn={[-0.08, 0, 0]}>
      <Box size={[WIDE, HIGH, 0.03]} at={[0, HIGH / 2, -0.05]} color="#f0dcb4" radius={0.01} />
      <group ref={page}>
        <Box size={[WIDE * 0.9, HIGH * 0.9, 0.02]} at={[0, HIGH * 0.48, 0]} color="#fffdf6" radius={0.008} />
        {[0.6, 0.5, 0.4].map((y, i) => (
          <Box key={y} size={[[0.7, 0.8, 0.5][i], 0.022, 0.006]} at={[[-0.08, -0.03, -0.18][i], y, 0.013]} color="#9db8bf" radius={0.003} />
        ))}
        <Part geometry={heart} at={[0.34, 0.41, 0.012]} scale={0.75} color={RED} />
      </group>
      <Part geometry={pocket} at={[0, 0, 0.05]} color={PAPER} roughness={0.6} />
      {[-1, 1].map((side) => (
        <Box
          key={side}
          size={[creaseLength * 0.96, 0.014, 0.01]}
          at={[(side * WIDE) / 4, HIGH * 0.23, 0.068]}
          turn={[0, 0, side * -crease]}
          color="#e0c999"
          radius={0.004}
        />
      ))}
      <group ref={lid} position={[0, HIGH, 0.03]}>
        <Part geometry={flap} at={[0, 0, 0.06]} color="#fff1d2" roughness={0.6} />
        <Rod r={0.115} h={0.05} sides={28} at={[0, -FLAP + 0.06, 0.09]} turn={[Math.PI / 2, 0, 0]} color={RED} roughness={0.2} />
        <Part geometry={heart} at={[0, -FLAP + 0.055, 0.12]} scale={0.6} color="#e8685a" roughness={0.2} />
      </group>
    </Group>
  );
}

const CODE: readonly (readonly [x: number, y: number, width: number, color: string])[] = [
  [-0.2, 0.36, 0.18, '#ff9d7a'], [0.02, 0.36, 0.2, '#ffe08a'],
  [-0.14, 0.29, 0.22, '#8fe3c8'], [0.1, 0.29, 0.14, '#fffaf0'],
  [-0.12, 0.22, 0.26, '#a9d6ff'],
  [-0.16, 0.15, 0.18, '#ffe08a'], [0.08, 0.15, 0.24, '#8fe3c8'],
  [-0.22, 0.08, 0.14, '#ff9d7a'],
];

function Laptop({ screen }: { screen: RefObject<ThreeGroup | null> }) {
  return (
    <group>
      <Box size={[0.74, 0.04, 0.46]} color="#cfd8dc" roughness={0.25} />
      <Box size={[0.62, 0.012, 0.22]} at={[0, 0.022, -0.05]} color="#46545c" radius={0.004} />
      <group ref={screen} position={[0, 0.02, -0.22]}>
        <Box size={[0.74, 0.48, 0.03]} at={[0, 0.24, -0.01]} color="#cfd8dc" roughness={0.25} />
        <mesh position={[0, 0.24, 0.007]}>
          <planeGeometry args={[0.67, 0.41]} />
          <meshBasicMaterial color="#1f4f5c" />
        </mesh>
        {CODE.map(([x, y, width, color]) => (
          <mesh key={`${x}${y}`} position={[x, y, 0.01]}>
            <planeGeometry args={[width, 0.03]} />
            <meshBasicMaterial color={color} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

const loops = [-1, 1].map((side) =>
  tube([[0, 0, 0], [side * 0.1, 0.1, 0.02], [side * 0.22, 0.08, 0.03], [side * 0.2, 0.01, 0.04], [0, 0, 0]], 0.02, 28, 8),
);
const tails = [-1, 1].map((side) => tube([[0, 0, 0], [side * 0.07, 0.01, 0.1], [side * 0.14, -0.02, 0.17]], 0.018, 12, 8));
const [PARCEL_W, PARCEL_H, PARCEL_D] = [1.06, 0.62, 0.72];

/** A parcel that unties itself and opens on a laptop. */
function ParcelPost({ id, open }: { id: string; open: boolean }) {
  const lid = useRef<ThreeGroup>(null);
  const bow = useRef<ThreeGroup>(null);
  const strands = useRef<ThreeGroup>(null);
  const laptop = useRef<ThreeGroup>(null);
  const screen = useRef<ThreeGroup>(null);
  useOpening(open, 1.2, (part) => {
    const loose = part(0, 0.35);
    // The string slips down to lie round the foot of the parcel.
    strands.current!.scale.set(1 + loose * 0.12, 1 - loose * 0.96, 1 + loose * 0.16);
    strands.current!.visible = loose < 0.98;
    bow.current!.position.set(0, (PARCEL_H + 0.09) * (1 - loose) + 0.03 * loose, loose * 0.52);
    lid.current!.rotation.x = -1.9 * part(0.3, 0.7);
    laptop.current!.position.y = 0.3 + part(0.45, 1) * 0.42;
    laptop.current!.visible = part(0.3, 0.32) > 0;
    screen.current!.rotation.x = 1.5 - 1.68 * part(0.6, 1);
  });
  return (
    <group>
      <Box size={[PARCEL_W, 0.03, PARCEL_D]} at={[0, 0.015, 0]} color={KRAFT} />
      {[-1, 1].map((side) => (
        <group key={side}>
          <Box size={[0.03, PARCEL_H, PARCEL_D]} at={[side * (PARCEL_W / 2 - 0.015), PARCEL_H / 2, 0]} color={KRAFT} radius={0.01} roughness={0.7} />
          <Box size={[PARCEL_W, PARCEL_H, 0.03]} at={[0, PARCEL_H / 2, side * (PARCEL_D / 2 - 0.015)]} color={KRAFT} radius={0.01} roughness={0.7} />
        </group>
      ))}
      <group ref={lid} position={[0, PARCEL_H, -PARCEL_D / 2]}>
        <Box size={[PARCEL_W + 0.05, 0.05, PARCEL_D + 0.05]} at={[0, 0.02, PARCEL_D / 2]} color="#d9a067" roughness={0.7} />
        <Box size={[PARCEL_W + 0.05, 0.12, 0.025]} at={[0, -0.03, PARCEL_D + 0.02]} color="#d9a067" radius={0.01} roughness={0.7} />
      </group>
      <group ref={strands}>
        {/* Open in the middle, so it can fall round the box. */}
        {[-1, 1].map((side) => (
          <group key={side}>
            <Box size={[0.035, PARCEL_H + 0.06, 0.03]} at={[-0.2, (PARCEL_H + 0.06) / 2, side * (PARCEL_D / 2 + 0.045)]} color={STRING} radius={0.01} />
            <Box size={[0.03, PARCEL_H + 0.06, 0.035]} at={[side * (PARCEL_W / 2 + 0.035), (PARCEL_H + 0.06) / 2, 0]} color={STRING} radius={0.01} />
          </group>
        ))}
      </group>
      <group ref={bow}>
        {[...loops, ...tails].map((geometry, i) => (
          <Part key={i} geometry={geometry} at={[-0.2, 0, 0]} color={STRING} />
        ))}
        <Ball r={0.04} at={[-0.2, 0.01, 0]} color={STRING} />
      </group>
      <Top open={open} />
      <Stamp id={id} size={0.4} at={[0.2, 0.29, PARCEL_D / 2 + 0.006]} />
      <group ref={laptop}>
        <Laptop screen={screen} />
      </group>
    </group>
  );
}

/** The string over the lid, which draws back to the edges. */
function Top({ open }: { open: boolean }) {
  const halves = useRef<(ThreeGroup | null)[]>([]);
  useOpening(open, 1.2, (part) => {
    const left = Math.max(0.001, 1 - part(0, 0.25));
    halves.current.forEach((half, i) => {
      if (!half) return;
      half.scale.set(i < 2 ? left : 1, 1, i < 2 ? 1 : left);
      half.visible = left > 0.01;
    });
  });
  const y = PARCEL_H + 0.06;
  return (
    <>
      {[-1, 1].map((side, i) => (
        <group key={`x${side}`} ref={(group) => void (halves.current[i] = group)} position={[side * (PARCEL_W / 2 + 0.05), y, 0]}>
          <Box size={[PARCEL_W / 2 + 0.05, 0.03, 0.035]} at={[(-side * (PARCEL_W / 2 + 0.05)) / 2, 0, 0]} color={STRING} radius={0.01} />
        </group>
      ))}
      {[-1, 1].map((side, i) => (
        <group key={`z${side}`} ref={(group) => void (halves.current[i + 2] = group)} position={[-0.2, y, side * (PARCEL_D / 2 + 0.06)]}>
          <Box size={[0.035, 0.03, PARCEL_D / 2 + 0.06]} at={[0, 0, (-side * (PARCEL_D / 2 + 0.06)) / 2]} color={STRING} radius={0.01} />
        </group>
      ))}
    </>
  );
}

const hill = extruded('card-hill', 0.004, (shape) => {
  shape.moveTo(-0.4, 0);
  shape.lineTo(0.4, 0);
  shape.lineTo(0.4, 0.2);
  shape.quadraticCurveTo(0.1, 0.34, -0.12, 0.12);
  shape.quadraticCurveTo(-0.26, 0.04, -0.4, 0.05);
}, THIN);
const cardRoof = extruded('card-roof', 0.004, (shape) => {
  shape.moveTo(-0.055, 0);
  shape.lineTo(0.055, 0);
  shape.lineTo(0, 0.05);
}, THIN);

/** A picture postcard of the town, standing on y = 0. */
function Postcard({ sky, sea, land }: { sky: string; sea: string; land: string }) {
  return (
    <group>
      <Box size={[0.9, 0.62, 0.022]} at={[0, 0.31, 0]} color={PAPER} radius={0.008} />
      <Box size={[0.8, 0.52, 0.004]} at={[0, 0.31, 0.011]} color={sky} radius={0.001} />
      <Box size={[0.8, 0.17, 0.004]} at={[0, 0.135, 0.013]} color={sea} radius={0.001} />
      <Part geometry={hill} at={[0, 0.06, 0.015]} color={land} />
      {[[0.08, 0.2, '#fff3dc', RED], [0.22, 0.25, '#ffd9a0', '#e2735a'], [0.31, 0.17, '#fff3dc', TEAL]].map(([x, y, wall, roof]) => (
        <Group key={x} at={[x as number, y as number, 0.02]}>
          <Box size={[0.085, 0.08, 0.004]} color={wall as string} radius={0.001} />
          <Part geometry={cardRoof} at={[0, 0.04, 0.001]} color={roof as string} />
        </Group>
      ))}
    </group>
  );
}

const SCENES = [
  { sky: '#ffcf9e', sea: '#4d93b0', land: '#6d9a52' },
  { sky: '#f7b7a2', sea: '#3f7fa0', land: '#88a84f' },
  { sky: '#bfe6ef', sea: '#3d9fb8', land: '#7cb35a' },
] as const;

/** A rack of postcards, whose front one lifts out and turns. */
function Rack({ id, open }: { id: string; open: boolean }) {
  const card = useRef<ThreeGroup>(null);
  useOpening(open, 1.3, (part) => {
    card.current!.position.set(0, 0.12 + part(0, 0.5) * 0.42, 0.24 + part(0.1, 0.5) * 0.16);
    card.current!.rotation.set(-0.14 * (1 - part(0, 0.5)), Math.PI * 2 * part(0.3, 1), 0);
  });
  return (
    <group>
      <Box size={[1.12, 0.08, 0.84]} at={[0, 0.04, 0]} color="#8a5634" />
      {[-0.32, -0.06, 0.2].map((z, i) => (
        <Group key={z} at={[0, 0.08 + (2 - i) * 0.14, z]}>
          <Rod r={0.02} h={1.02} at={[0, 0.16, 0.11]} turn={[0, 0, Math.PI / 2]} color={BRASS} roughness={0.15} />
          {[-0.5, 0.5].map((x) => (
            <Rod key={x} r={0.02} h={0.3 + (2 - i) * 0.14} at={[x, 0.02 - (2 - i) * 0.07, 0.11]} color={BRASS} roughness={0.15} />
          ))}
        </Group>
      ))}
      {[-0.54, 0.54].map((x) => (
        <group key={x}>
          <Rod r={0.028} h={1.1} at={[x, 0.6, -0.36]} color={BRASS} roughness={0.15} />
          <Ball r={0.055} at={[x, 1.18, -0.36]} color={BRASS} roughness={0.15} />
        </group>
      ))}
      <Group at={[0.03, 0.42, -0.3]} turn={[-0.14, 0, -0.025]}>
        <Postcard {...SCENES[0]} />
      </Group>
      <Group at={[-0.02, 0.27, -0.03]} turn={[-0.14, 0, 0.02]}>
        <Postcard {...SCENES[1]} />
      </Group>
      <group ref={card}>
        <Postcard {...SCENES[2]} />
        <Stamp id={id} size={0.3} at={[-0.23, 0.42, 0.022]} fill="#2f6f9f" />
        {/* The back, seen as it turns. */}
        {[0.42, 0.32, 0.22].map((y) => (
          <Box key={y} size={[0.36, 0.014, 0.004]} at={[-0.2, y, -0.013]} color="#9db8bf" radius={0.001} />
        ))}
        <Box size={[0.13, 0.15, 0.004]} at={[0.32, 0.48, -0.013]} color={RED} radius={0.001} />
        <Box size={[0.012, 0.5, 0.004]} at={[0.04, 0.31, -0.013]} color="#d9c4a0" radius={0.001} />
      </group>
    </group>
  );
}

/** Any link without a model of its own. */
function PlainLetter({ id }: { id: string }) {
  return (
    <Group at={[0, 0.4, 0]} turn={[-0.08, 0, 0]}>
      <Envelope size={[1.1, 0.74]} seal={TEAL} />
      <Stamp id={id} size={0.2} at={[0.4, 0.22, 0.045]} />
    </Group>
  );
}

const MODELS: Readonly<Record<string, typeof Rack>> = { email: Letter, github: ParcelPost, linkedin: Rack };

/** True for a link whose model has its own way of opening. */
export const opensItself = (id: string) => id in MODELS;

export default function MailModel({ id, open }: { id: string; open: boolean }) {
  const Model = MODELS[id] ?? PlainLetter;
  return <Model id={id} open={open} />;
}
