import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type { Group as ThreeGroup } from 'three';
import { useMoving } from '../moving';
import { Ball, Box, Group, Part, Scatter, arch, roundedBox, type Placement } from './kit';
import { TRIM } from './parts';
import Train from './Train';
import { trainAt } from './timetable';
import { RAILWAY, STAIRS } from './town-plan';

/** The train is made for a track this wide between its rails. */
const SCALE = 1.2;
const GAUGE = 0.4 * SCALE;
const LENGTH = (RAILWAY.end + 1) * 2;

function Track() {
  const sleepers = useMemo(() => {
    const items: Placement[] = [];
    for (let x = -LENGTH / 2 + 0.3; x < LENGTH / 2; x += 0.56) {
      items.push({ at: [x, 0.13, 0], scale: [0.24, 0.1, 1.5], color: '#7a4f33' });
    }
    return items;
  }, []);
  return (
    <>
      <Box size={[LENGTH, 0.14, 1.9]} at={[0, 0.05, 0]} color="#b7a58c" radius={0.05} />
      <Scatter geometry={roundedBox([1, 1, 1], 0.05)} items={sleepers} />
      {[-GAUGE, GAUGE].map((z) => (
        <Box key={z} size={[LENGTH, 0.1, 0.08]} at={[0, 0.23, z]} color="#8d979e" radius={0.02} />
      ))}
      {/* Boards to walk over, between the town's stairs. */}
      {STAIRS.map((x) => (
        <Group key={x} at={[x, 0, 0]}>
          {[-0.82, 0, 0.82].map((z) => (
            <Box key={z} size={[2.4, 0.24, z ? 0.5 : 0.7]} at={[0, 0.12, z]} color="#c98f56" radius={0.03} />
          ))}
        </Group>
      ))}
    </>
  );
}

/** A small hill with an arch in it, on the way out of town. */
function Tunnel({ side }: { side: 1 | -1 }) {
  return (
    <Group at={[side * RAILWAY.end, 0, 0]}>
      <Ball r={1} scale={[4.6, 6.4, 3.8]} at={[side * 3.8, -2.5, 0]} color="#79b357" roughness={0.8} />
      <Group turn={[0, -side * (Math.PI / 2), 0]}>
        <Part geometry={arch(2.7, 3, 1.6)} at={[0, 0, -0.6]} color={TRIM} />
        <Part geometry={arch(2, 2.55, 0.1)} at={[0, 0, 0.2]} color="#33261f" roughness={0.95} />
      </Group>
    </Group>
  );
}

function TownTrain() {
  const ref = useRef<ThreeGroup>(null);
  const travelled = useRef(0);
  const moving = useMoving();
  useFrame(({ clock }) => {
    const x = trainAt(moving ? clock.elapsedTime : 0);
    ref.current!.position.x = x;
    travelled.current = -x / SCALE;
  });
  return (
    <group ref={ref} position={[trainAt(0), 0, 0]} rotation={[0, -Math.PI / 2, 0]} scale={SCALE}>
      <Train travelled={travelled} />
    </group>
  );
}

/** The railway across the town, with a tunnel at each end and a train that calls at the station. */
export default function Railway() {
  return (
    <Group at={[0, RAILWAY.y, RAILWAY.z]}>
      <Track />
      <Tunnel side={-1} />
      <Tunnel side={1} />
      <TownTrain />
    </Group>
  );
}
