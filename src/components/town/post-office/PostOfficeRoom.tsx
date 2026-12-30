import { useEffect, useMemo } from 'react';
import { TorusGeometry } from 'three';
import Clock from '../models/Clock';
import { GuineaPig, type Resident } from '../models/GuineaPigs';
import { Ball, Box, Group, Part, Rod, Scatter, arch, extruded, roundedBox, type Placement, type Vec3 } from '../models/kit';
import { TRIM, WOOD } from '../models/parts';
import { Envelope, LetterBasket, MailSack, PAPER, Parcel, Pigeonholes, Postbox, RED } from '../models/Post';
import Sway from '../models/Sway';
import Exhibit from '../room/Exhibit';
import LookAround from '../room/LookAround';
import RoomCanvas from '../room/RoomCanvas';
import Shell from '../room/Shell';
import type { Selection } from '../room/items';
import { lettering, twoLines } from '../room/textures';
import MailModel, { opensItself } from './MailModels';
import { COUNTER, type Mail } from './mail';

const TEAL = '#2f8f86';
const BRASS = '#eab944';
const INK = '#4a2a1c';

const COLORS = {
  background: '#8a5a38',
  wall: '#fbf0d9',
  sides: '#f6e6c6',
  ceiling: '#fff6e2',
  skirting: TEAL,
  beams: '#b9783f',
  planks: ['#c99a66', '#bf8d59', '#d3a673'],
} as const;

/** The models open by themselves, so they only come a little closer. */
const LIFT: Vec3 = [0, 0, 0.12];
const DIP = { wide: 0.16, narrow: 0.26 };

const panels: Placement[] = Array.from({ length: 6 }, (_, i) => ({
  at: [(i - 2.5) * (COUNTER.width / 6), 0.5, COUNTER.depth / 2 - 0.02],
  scale: [COUNTER.width / 6 - 0.2, 0.52, 0.05],
  color: '#b87440',
}));

function Counter({ mail, ...selection }: Selection & { mail: Mail[] }) {
  const { at, width, depth, top } = COUNTER;
  const front = at[2] + depth / 2;
  return (
    <>
      <Group at={at}>
        <Box size={[width, top - 0.08, depth - 0.08]} at={[0, (top - 0.08) / 2, 0]} color="#a5642f" />
        <Scatter geometry={roundedBox([1, 1, 1], 0.05)} items={panels} />
        <Box size={[width + 0.1, 0.16, depth]} at={[0, 0.08, 0]} color={INK} />
        <Box size={[width + 0.24, 0.12, depth + 0.14]} at={[0, top - 0.06, 0]} color="#dba35f" roughness={0.25} />
        <Rod r={0.025} h={width} at={[0, 0.2, depth / 2 + 0.1]} turn={[0, 0, Math.PI / 2]} color={BRASS} roughness={0.15} />
      </Group>
      {mail.map(({ link, at: spot, scale, address }) => (
        <Exhibit
          key={link.id}
          id={link.id}
          name={link.label}
          at={spot}
          scale={scale}
          lift={LIFT}
          turns={!opensItself(link.id)}
          plate={{
            size: [address ? 1.5 : 1.15 * Math.min(1, scale), address ? 0.34 : 0.28],
            at: [0, -0.3, front + 0.06 - spot[2]],
            fill: address ? RED : PAPER,
            ink: address ? PAPER : INK,
            frame: BRASS,
          }}
          {...selection}
        >
          <MailModel id={link.id} open={selection.open === link.id} />
        </Exhibit>
      ))}
    </>
  );
}

/** Andrew's line, hung over the counter. */
function Sign({ line }: { line: string }) {
  const [width, height] = [3.55, 0.72];
  const face = useMemo(() => lettering(twoLines(line).split('\n'), [width, height], TEAL, PAPER), [line, width, height]);
  useEffect(() => () => face.dispose(), [face]);
  return (
    <Group at={[0, 4.36, -2.3]}>
      {[-1.4, 1.4].map((x) => (
        <Rod key={x} r={0.022} h={0.8} at={[x, 0.75, 0]} color={BRASS} roughness={0.2} />
      ))}
      <Box size={[width + 0.18, height + 0.18, 0.1]} color={BRASS} />
      <mesh position={[0, 0, 0.056]}>
        <planeGeometry args={[width, height]} />
        <meshStandardMaterial map={face} emissive="#ffffff" emissiveMap={face} emissiveIntensity={0.18} roughness={0.6} />
      </mesh>
    </Group>
  );
}

const pane = arch(1.9, 2, 0.04);
const slope = extruded('window-hill', 0.01, (shape) => {
  shape.moveTo(-0.95, 0);
  shape.lineTo(0.35, 0);
  shape.quadraticCurveTo(0.1, 0.34, -0.3, 0.62);
  shape.quadraticCurveTo(-0.6, 0.9, -0.95, 0.94);
}, 0.004);
const gable = extruded('window-gable', 0.01, (shape) => {
  shape.moveTo(-0.15, 0);
  shape.lineTo(0.15, 0);
  shape.lineTo(0, 0.13);
}, 0.004);
const HOUSES: readonly (readonly [number, number, string, string])[] = [
  [-0.72, 0.8, '#fff3dc', '#e2735a'], [-0.42, 0.62, '#ffd9a0', TEAL], [-0.74, 0.46, '#f7c9b4', '#cf5a42'],
  [-0.4, 0.3, '#fff3dc', '#e2735a'], [-0.06, 0.24, '#fbeccb', '#cf5a42'], [-0.7, 0.16, '#ffe3b0', TEAL],
];

/** The harbour from halfway up the hill. */
function TownWindow() {
  return (
    <Group at={[-3.95, 2.25, -3.18]}>
      <Part geometry={arch(2.2, 2.2, 0.1)} at={[0, -0.05, 0]} color={TRIM} />
      <mesh geometry={pane} position={[0, 0, 0.05]}>
        <meshBasicMaterial color="#aee0f5" />
      </mesh>
      <mesh position={[0, 0.41, 0.122]}>
        <planeGeometry args={[1.86, 0.82]} />
        <meshBasicMaterial color="#3fa3c4" />
      </mesh>
      {[[0.42, 0.66, 0.6], [0.6, 0.46, 0.4], [0.35, 0.24, 0.5]].map(([x, y, w]) => (
        <mesh key={y} position={[x, y, 0.124]}>
          <planeGeometry args={[w, 0.025]} />
          <meshBasicMaterial color="#d5f1f7" />
        </mesh>
      ))}
      {[[0.25, 1.42, 0.17], [0.45, 1.46, 0.22], [0.64, 1.4, 0.14]].map(([x, y, r]) => (
        <mesh key={x} position={[x, y, 0.124]}>
          <circleGeometry args={[r, 28]} />
          <meshBasicMaterial color="#ffffff" />
        </mesh>
      ))}
      <Part geometry={slope} at={[0, 0, 0.13]} color="#7fb558" />
      {HOUSES.map(([x, y, wall, roof]) => (
        <Group key={`${x}${y}`} at={[x, y, 0.145]}>
          <Box size={[0.24, 0.2, 0.012]} color={wall} radius={0.004} />
          <Box size={[0.06, 0.08, 0.006]} at={[0, -0.02, 0.008]} color="#7fa6b5" radius={0.002} />
          <Part geometry={gable} at={[0, 0.1, 0.002]} color={roof} />
        </Group>
      ))}
      <Group at={[0.5, 0.56, 0.14]}>
        <Part geometry={extruded('sail', 0.01, (shape) => { shape.moveTo(0, 0); shape.lineTo(0.3, 0); shape.lineTo(0, 0.46); shape.lineTo(0, 0); }, 0.004)} at={[0.02, 0.05, 0]} scale={0.8} color={PAPER} />
        <Box size={[0.36, 0.07, 0.03]} at={[0.04, 0, 0]} color={RED} />
      </Group>
      <Box size={[0.07, 1.96, 0.05]} at={[0, 0.98, 0.18]} color={TRIM} />
      <Box size={[1.9, 0.07, 0.05]} at={[0, 1, 0.18]} color={TRIM} />
      <Box size={[2.4, 0.12, 0.34]} at={[0, -0.06, 0.12]} color={WOOD} />
      {[-0.7, 0.75].map((x) => (
        <Group key={x} at={[x, 0, 0.2]}>
          <Rod r={0.09} top={0.13} h={0.18} at={[0, 0.09, 0]} color={RED} />
          <Ball r={0.16} at={[0, 0.26, 0]} color="#5fae4e" />
          {[[-0.09, 0.36], [0.04, 0.42], [0.12, 0.31]].map(([dx, y]) => (
            <Ball key={dx} r={0.055} at={[dx, y, 0.09]} color="#ffd25e" />
          ))}
        </Group>
      ))}
    </Group>
  );
}

/** A tall wall clock with a pendulum. */
function WallClock() {
  return (
    <Group at={[3.95, 0, -3.08]}>
      <Box size={[1, 1.72, 0.2]} at={[0, 2.35, 0]} color="#a5642f" />
      <Box size={[0.78, 1.46, 0.02]} at={[0, 2.33, 0.1]} color="#5d3620" />
      <Box size={[1.16, 0.12, 0.3]} at={[0, 1.46, 0.02]} color="#c98a50" />
      <Box size={[0.8, 0.14, 0.24]} at={[0, 1.34, 0.01]} color="#a5642f" />
      <Sway at={[0, 3.1, 0.14]} tilt={[0, 0, 0.17]} speed={3.1}>
        <Rod r={0.018} h={1.14} at={[0, -0.57, 0]} color={BRASS} roughness={0.15} />
        <Rod r={0.18} h={0.05} sides={36} at={[0, -1.16, 0]} turn={[Math.PI / 2, 0, 0]} color={BRASS} roughness={0.12} />
      </Sway>
      <Rod r={0.98} h={0.2} sides={56} at={[0, 3.82, 0.02]} turn={[Math.PI / 2, 0, 0]} color="#a5642f" />
      <Clock r={0.76} at={[0, 3.82, 0.14]} rim={BRASS} />
      <Ball r={0.12} at={[0, 4.86, 0.04]} color={BRASS} roughness={0.15} />
    </Group>
  );
}

const cuff = new TorusGeometry(0.44, 0.075, 12, 36);
const STAMPER: Resident = { coat: 'silver-agouti', scale: 0.4, from: [-3.05, 0, 0.72], to: [-3.05, 0, 0.72], rest: 9, pastime: 'munch', facing: -0.35 };
const SORTER: Resident = { coat: 'golden-agouti', scale: 0.38, from: [-1.2, 0, 0.05], to: [1.35, 0, 0.05], rest: 4, pastime: 'idle', offset: 2, letter: true };
const SLEEPER: Resident = { coat: 'tortoiseshell-white', scale: 0.38, from: [3, 0.46, 0.35], to: [3, 0.46, 0.35], rest: 9, pastime: 'nap', facing: -2.5 };

/** One stamps, one carries letters along, and one is asleep on the job. */
function Clerks() {
  return (
    <group>
      <GuineaPig resident={STAMPER} seed={1} />
      <Group at={[-2.2, 0, 0.5]} turn={[0, 0.2, 0]}>
        <Box size={[0.8, 0.26, 0.6]} at={[0, 0.13, 0]} color="#b9783f" />
        <Box size={[0.24, 0.05, 0.18]} at={[0.24, 0.285, -0.14]} color="#38505a" />
        <Box size={[0.19, 0.02, 0.13]} at={[0.24, 0.315, -0.14]} color={RED} />
        <Group at={[-0.12, 0.28, 0.08]} turn={[-Math.PI / 2, 0, 0.2]}>
          <Envelope size={[0.36, 0.24]} />
        </Group>
        <Sway at={[-0.26, 0.335, -0.17]} tilt={[0, 0, 0]} bob={0.045} speed={2.4}>
          <Box size={[0.15, 0.05, 0.12]} at={[0, 0, 0]} color={INK} />
          <Rod r={0.03} h={0.12} at={[0, 0.08, 0]} color={RED} />
          <Ball r={0.05} at={[0, 0.16, 0]} color={RED} roughness={0.2} />
        </Sway>
      </Group>
      <GuineaPig resident={SORTER} seed={2} />
      <Group at={[3, 0, 0.35]}>
        <Ball r={0.52} scale={[1, 0.72, 0.95]} at={[0, 0.33, 0]} color="#e2cfa4" roughness={0.75} />
        <Rod r={0.44} top={0.47} h={0.14} at={[0, 0.56, 0]} color="#e2cfa4" roughness={0.75} />
        <Part geometry={cuff} at={[0, 0.62, 0]} turn={[Math.PI / 2, 0, 0]} color="#d3bb86" roughness={0.75} />
        <Group at={[0, 0.3, 0.5]} turn={[-0.1, 0, 0]}>
          <Envelope size={[0.34, 0.22]} color="#f3e3bd" seal={TEAL} />
        </Group>
      </Group>
      <GuineaPig resident={SLEEPER} seed={3} />
    </group>
  );
}

function Furnishings() {
  return (
    <group>
      <TownWindow />
      <WallClock />
      <Pigeonholes size={[4.5, 2.35, 0.34]} columns={9} rows={5} at={[0, 1.5, -3.02]} seed={11} />
      <Box size={[4.8, 0.12, 0.46]} at={[0, 3.92, -3]} color="#dba35f" />
      <Box size={[4.7, 1.5, 0.4]} at={[0, 0.75, -3]} color="#a5642f" />
      <Postbox at={[0, COUNTER.top, -1.92]} scale={1.28} />
      <Parcel size={[0.9, 0.6, 0.7]} at={[-4.72, 0, -1.5]} turn={0.15} />
      <Parcel size={[0.66, 0.44, 0.54]} at={[-4.74, 0.6, -1.5]} turn={-0.2} color="#d9a56a" />
      <Parcel size={[0.4, 0.3, 0.36]} at={[-4.7, 1.04, -1.5]} turn={0.3} />
      <MailSack at={[4.7, 0, -1.5]} turn={-0.3} scale={1.25} open />
      <MailSack at={[4.65, 0, -0.55]} turn={-0.7} scale={0.95} />
      <LetterBasket at={[-4.35, 0, -0.45]} scale={1.5} />
      {[-2.7, 2.7].map((x) => (
        <pointLight key={x} position={[x, 3.4, 1]} color="#fff0d2" intensity={5} distance={8} />
      ))}
      {/* Email is the best lit. */}
      <pointLight position={[0, 3.3, 0.6]} color="#fff3da" intensity={8} distance={5} />
    </group>
  );
}

function Room({ line, mail, ...selection }: Selection & { line: string; mail: Mail[] }) {
  const gaze = mail.find(({ link }) => link.id === selection.open)?.at;
  return (
    <>
      <Shell {...COLORS} />
      <LookAround gaze={gaze} dip={DIP} />
      <Furnishings />
      <Sign line={line} />
      <Counter mail={mail} {...selection} />
      <Clerks />
    </>
  );
}

export default function PostOfficeRoom({ onLost, ...props }: Selection & { line: string; mail: Mail[]; onLost(): void }) {
  return (
    <RoomCanvas place="post-office" onLost={onLost} onOpen={props.onOpen}>
      <Room {...props} />
    </RoomCanvas>
  );
}
