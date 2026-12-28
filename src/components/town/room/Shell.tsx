import { useMemo } from 'react';
import { Box, Group, Part, Scatter, arch, roundedBox, type Placement, type Vec3 } from '../models/kit';
import { TRIM, WOOD } from '../models/parts';
import { useSoftware } from './RoomCanvas';

/** An arched window onto the bright sky. */
function Window({ at, turn }: { at: Vec3; turn: number }) {
  return (
    <Group at={at} turn={[0, turn, 0]}>
      <Part geometry={arch(1.5, 2.4, 0.08)} color={TRIM} />
      <mesh geometry={arch(1.24, 2.22, 0.04)} position={[0, 0.1, 0.05]}>
        <meshBasicMaterial color="#a8dcf5" />
      </mesh>
      <Box size={[0.07, 2.2, 0.05]} at={[0, 1.2, 0.09]} color={TRIM} />
      <Box size={[1.24, 0.07, 0.05]} at={[0, 1.1, 0.09]} color={TRIM} />
      <Box size={[1.7, 0.12, 0.3]} at={[0, -0.02, 0.1]} color={WOOD} />
    </Group>
  );
}

interface Colors {
  background: string;
  wall: string;
  sides: string;
  ceiling: string;
  skirting: string;
  beams: string;
  planks: readonly [string, string, string];
}

/** The soft light that every room shares. */
export function RoomLight() {
  const software = useSoftware();
  return (
    <>
      <hemisphereLight args={['#fff2d8', '#8a5a38', 1.1]} />
      <directionalLight
        position={[3, 7, 6]}
        color="#ffe7c0"
        intensity={1.4}
        castShadow={!software}
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-7}
        shadow-camera-right={7}
        shadow-camera-top={7}
        shadow-camera-bottom={-3}
        shadow-bias={-0.0004}
        shadow-normalBias={0.04}
      />
    </>
  );
}

/** The light, floor, walls, ceiling and side windows that every room starts from. */
export default function Shell({ background, wall, sides, ceiling, skirting, beams, planks }: Colors) {
  const floor = useMemo<Placement[]>(
    () =>
      Array.from({ length: 26 * 3 }, (_, i) => {
        const column = i % 26;
        const row = Math.floor(i / 26);
        return {
          at: [-6.25 + column * 0.5, -0.05, -1.6 + row * 3.8 - (column % 2) * 0.9],
          scale: [0.49, 0.1, 3.76],
          color: planks[(column * 7 + row * 3) % 3],
        };
      }),
    [planks],
  );

  return (
    <>
      <color attach="background" args={[background]} />
      <RoomLight />
      <Scatter geometry={roundedBox([1, 1, 1], 0.01)} items={floor} roughness={0.55} />
      <Box size={[13, 6.4, 0.3]} at={[0, 3.2, -3.35]} color={wall} />
      {[-5.6, 5.6].map((x) => (
        <Box key={x} size={[0.3, 6.4, 13]} at={[x, 3.2, 3]} color={sides} />
      ))}
      <Box size={[13, 0.24, 0.12]} at={[0, 0.12, -3.14]} color={skirting} />
      <Box size={[13, 0.3, 13]} at={[0, 6.4, 3]} color={ceiling} />
      {[-2.4, 0.4, 3.2].map((z) => (
        <Box key={z} size={[12, 0.24, 0.3]} at={[0, 5.55, z]} color={beams} />
      ))}
      <Window at={[-5.42, 1.3, 0.6]} turn={Math.PI / 2} />
      <Window at={[5.42, 1.3, 0.6]} turn={-Math.PI / 2} />
    </>
  );
}
