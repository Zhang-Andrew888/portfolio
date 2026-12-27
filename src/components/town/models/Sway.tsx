import { useRef, type ReactNode } from 'react';
import { useFrame } from '@react-three/fiber';
import type { Group as ThreeGroup } from 'three';
import { useMoving } from '../moving';
import type { Vec3 } from './kit';

interface SwayProps {
  at?: Vec3;
  /** Radians of tilt about each axis. */
  tilt: Vec3;
  /** Height of the rise and fall. */
  bob?: number;
  speed?: number;
  phase?: number;
  children: ReactNode;
}

/** Rocks its children gently about their own base. */
export default function Sway({ at = [0, 0, 0], tilt, bob = 0, speed = 1.4, phase = 0, children }: SwayProps) {
  const ref = useRef<ThreeGroup>(null);
  const moving = useMoving();

  useFrame(({ clock }) => {
    const wave = moving ? Math.sin(clock.elapsedTime * speed + phase) : 0;
    const group = ref.current!;
    group.rotation.set(tilt[0] * wave, tilt[1] * wave, tilt[2] * wave);
    group.position.set(at[0], at[1] + bob * wave, at[2]);
  });

  return <group ref={ref}>{children}</group>;
}
