import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { BackSide, CylinderGeometry, ExtrudeGeometry, MeshStandardMaterial, Path, Shape, TorusGeometry, type Group as ThreeGroup } from 'three';
import { Ball, Box, Group, Part, Rod, Scatter, arch, paint, roundedBox, type Placement } from '../models/kit';
import { ALCOVE, BRASS, BRICKS, EDGING, IRON, LAMPLIGHT, MORTAR, PAVING, SANDSTONE, SIGN } from '../models/station-look';
import Train from '../models/Train';
import { useMoving } from '../moving';
import { RoomLight } from '../room/Shell';
import { bricks, lettering } from '../room/textures';

const SIDE = 5.6;
const WALL_BACK = -5.5;
/** The platform ends here, and the track runs behind it. */
const EDGE = -2.7;
const TRACK = { y: -0.42, z: -4.05 };
/** The roof springs from the side walls at this height, and rises this much for its width. */
const SPRING = 4.3;
const FLAT = 0.4;

const TRAIN = { scale: 1.45, from: 17, at: 1.95, seconds: 2.8 };

/** A side wall, with an arch for the track. Drawn as seen from inside the left wall, with z along it. */
function sideWall() {
  const [near, far] = [9, WALL_BACK];
  const shape = new Shape();
  shape.moveTo(far, TRACK.y);
  shape.lineTo(near, TRACK.y);
  shape.lineTo(near, SPRING);
  shape.lineTo(far, SPRING);
  const [half, top] = [1.25, 2.9];
  const hole = new Path();
  hole.moveTo(TRACK.z - half, TRACK.y);
  hole.lineTo(TRACK.z + half, TRACK.y);
  hole.lineTo(TRACK.z + half, top - half);
  hole.absarc(TRACK.z, top - half, half, 0, Math.PI, false);
  shape.holes.push(hole);
  return new ExtrudeGeometry(shape, { depth: 0.3, bevelEnabled: false, curveSegments: 24 });
}

const side = sideWall();
const vault = new CylinderGeometry(SIDE, SIDE, 15, 40, 1, true, 0, Math.PI);
const rib = new TorusGeometry(SIDE - 0.05, 0.09, 8, 40, Math.PI);

function Walls() {
  const [back, sides] = useMemo(() => {
    const make = (size: readonly [number, number]) => new MeshStandardMaterial({ map: bricks(BRICKS, MORTAR, size), roughness: 0.85 });
    // The side walls are measured in units already, so one unit of brickwork is enough.
    return [make([12, 9]), make([1, 1])];
  }, []);
  useEffect(
    () => () => {
      for (const material of [back, sides]) {
        material.map!.dispose();
        material.dispose();
      }
    },
    [back, sides],
  );
  return (
    <>
      <mesh material={back} position={[0, 4, WALL_BACK]} receiveShadow>
        <planeGeometry args={[12, 9]} />
      </mesh>
      {[-1, 1].map((x) => (
        <Group key={x}>
          <mesh geometry={side} material={sides} position={[x > 0 ? SIDE : -SIDE - 0.3, 0, 0]} rotation={[0, -Math.PI / 2, 0]} scale={[1, 1, -1]} receiveShadow />
          <Box size={[0.5, 0.26, 15]} at={[x * SIDE, SPRING, 2]} color={IRON} />
          <Box size={[3, 5, 0.1]} at={[x * (SIDE + 1.9), 2, WALL_BACK]} color="#2b211d" roughness={1} />
        </Group>
      ))}
      {/* Blind arches along the far side of the track. */}
      {[-4.4, -2.2, 0, 2.2, 4.4].map((x) => (
        <Group key={x} at={[x, TRACK.y, WALL_BACK]}>
          <Part geometry={arch(1.75, 3.3, 0.16)} color={SANDSTONE} roughness={0.8} />
          <Part geometry={arch(1.4, 3.1, 0.2)} color={ALCOVE} roughness={0.9} />
        </Group>
      ))}
    </>
  );
}

function GlassRoof() {
  return (
    <Group at={[0, SPRING, 2]} scale={[1, FLAT, 1]}>
      <mesh geometry={vault} rotation={[Math.PI / 2, Math.PI / 2, 0]}>
        <meshBasicMaterial color="#cfe9f2" side={BackSide} />
      </mesh>
      {[-7.3, -5.2, -3.1, -1, 1.1].map((z) => (
        <mesh key={z} geometry={rib} material={paint(IRON)} position={[0, 0, z]} />
      ))}
      {[0.2, 0.35, 0.5, 0.65, 0.8].map((turn) => (
        <Rod key={turn} r={0.05} h={15} at={[Math.cos(turn * Math.PI) * (SIDE - 0.06), Math.sin(turn * Math.PI) * (SIDE - 0.06), 0]} turn={[Math.PI / 2, 0, 0]} color={IRON} />
      ))}
    </Group>
  );
}

function Ground() {
  const [paving, sleepers] = useMemo(() => {
    const paving: Placement[] = [];
    for (let row = 0; row < 11; row += 1) {
      for (let column = 0; column < 13; column += 1) {
        paving.push({
          at: [-6 + column + (row % 2) * 0.5 - 0.25, -0.05, EDGE + 0.95 + row],
          scale: [0.98, 0.1, 0.98],
          color: PAVING[(column * 7 + row * 5) % 3],
        });
      }
    }
    const sleepers = Array.from({ length: 24 }, (_, i): Placement => ({ at: [-8.05 + i * 0.7, TRACK.y - 0.12, TRACK.z], scale: [0.3, 0.12, 2], color: '#6b4630' }));
    return [paving, sleepers];
  }, []);
  return (
    <>
      <Scatter geometry={roundedBox([1, 1, 1], 0.02)} items={paving} roughness={0.7} />
      {/* The pale line to stand behind. */}
      <Box size={[SIDE * 2, 0.5, 0.45]} at={[0, -0.24, EDGE + 0.225]} color={EDGING} />
      <Box size={[17, 0.1, 3]} at={[0, TRACK.y - 0.2, TRACK.z]} color="#8f8171" roughness={0.95} />
      <Scatter geometry={roundedBox([1, 1, 1], 0.05)} items={sleepers} />
      {[-0.58, 0.58].map((z) => (
        <Box key={z} size={[17, 0.1, 0.09]} at={[0, TRACK.y - 0.05, TRACK.z + z]} color="#9aa3a8" />
      ))}
    </>
  );
}

/** The train pulls in from the right as the visitor walks in, and stays. */
function ArrivingTrain() {
  const ref = useRef<ThreeGroup>(null);
  const time = useRef(0);
  const travelled = useRef(0);
  const moving = useMoving();
  useFrame((_, delta) => {
    time.current = moving ? Math.min(1, time.current + Math.min(delta, 0.1) / TRAIN.seconds) : 1;
    const away = (TRAIN.from - TRAIN.at) * (1 - time.current) ** 3;
    ref.current!.position.x = TRAIN.at + away;
    travelled.current = -away / TRAIN.scale;
  });
  return (
    <group ref={ref} position={[TRAIN.from, TRACK.y - 0.24 * TRAIN.scale + 0.32, TRACK.z]} rotation={[0, -Math.PI / 2, 0]} scale={TRAIN.scale}>
      <Train carriages={2} travelled={travelled} />
    </group>
  );
}

/** Hangs from the roof above the train, or beside the board on a narrow screen. */
function PlatformSign({ narrow }: { narrow: boolean }) {
  const face = useMemo(() => lettering([SIGN.text], [1, 1], SIGN.fill, SIGN.ink), []);
  useEffect(() => () => face.dispose(), [face]);
  return (
    <Group at={narrow ? [1.2, 5, -2.2] : [0, 4.1, -3]} scale={narrow ? 0.5 : 1}>
      <Rod r={0.03} h={1.6} at={[0, 1.3, 0]} color={IRON} />
      <Rod r={0.58} h={0.1} turn={[Math.PI / 2, 0, 0]} color={BRASS} />
      <mesh position={[0, 0, 0.056]}>
        <circleGeometry args={[0.5, 40]} />
        <meshBasicMaterial map={face} toneMapped={false} />
      </mesh>
    </Group>
  );
}

function Lamp({ x }: { x: number }) {
  return (
    <Group at={[x, 0, -2]}>
      <Rod r={0.14} top={0.09} h={0.3} at={[0, 0.15, 0]} color={IRON} />
      <Rod r={0.05} h={2.3} at={[0, 1.4, 0]} color={IRON} />
      <Ball r={0.2} at={[0, 2.7, 0]} color={LAMPLIGHT} roughness={0.3} />
      <Rod r={0.14} top={0.03} h={0.14} at={[0, 2.92, 0]} color={IRON} />
      <pointLight position={[0, 2.7, 0.5]} color="#ffcf8a" intensity={7} distance={7} />
    </Group>
  );
}

/** An old brick railway platform under a glass roof, with a steam train standing at it. */
export default function Platform({ narrow }: { narrow: boolean }) {
  return (
    <>
      <color attach="background" args={['#2b211d']} />
      <RoomLight />
      <Walls />
      <GlassRoof />
      <Ground />
      <ArrivingTrain />
      <PlatformSign narrow={narrow} />
      <Lamp x={4.8} />
    </>
  );
}
