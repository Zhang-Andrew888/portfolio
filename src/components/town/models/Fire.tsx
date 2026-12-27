import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type { Group as ThreeGroup } from 'three';
import { useMoving } from '../moving';
import { Group, sphere, type Vec3 } from './kit';

/** Something that gives off light, so shade never dulls it. */
export function Glow({ color, at, scale }: { color: string; at?: Vec3; scale: Vec3 }) {
  return (
    <mesh geometry={sphere()} position={at as [number, number, number]} scale={scale as [number, number, number]}>
      <meshBasicMaterial color={color} />
    </mesh>
  );
}

export function Fire({ at, scale, phase = 0 }: { at: Vec3; scale: number; phase?: number }) {
  const ref = useRef<ThreeGroup>(null);
  const moving = useMoving();
  useFrame(({ clock }) => {
    const t = moving ? clock.elapsedTime * 7 + phase : phase;
    ref.current!.scale.set(1 + Math.sin(t * 1.3) * 0.07, 1 + Math.sin(t) * 0.12, 1 + Math.cos(t * 1.1) * 0.07);
  });
  return (
    <Group at={at} scale={scale}>
      <group ref={ref}>
        <Glow color="#f2622e" at={[0, 0.2, 0]} scale={[0.17, 0.26, 0.17]} />
        <Glow color="#f2622e" at={[0.02, 0.42, 0]} scale={[0.09, 0.2, 0.09]} />
        <Glow color="#f2622e" at={[-0.13, 0.22, 0.02]} scale={[0.08, 0.2, 0.08]} />
        <Glow color="#f2622e" at={[0.14, 0.2, 0.02]} scale={[0.08, 0.17, 0.08]} />
        <Glow color="#ffb23e" at={[0, 0.17, 0.09]} scale={[0.12, 0.19, 0.12]} />
        <Glow color="#fff0a8" at={[0, 0.12, 0.16]} scale={[0.07, 0.11, 0.07]} />
      </group>
    </Group>
  );
}
