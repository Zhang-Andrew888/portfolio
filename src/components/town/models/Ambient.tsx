import { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Group as ThreeGroup, InstancedMesh, MeshStandardMaterial, Object3D } from 'three';
import { useMoving } from '../moving';
import { Ball, Box, sphere, type Vec3 } from './kit';
import { LOTS, chimneyTop, planTown } from './town-plan';

/** Circles in the sky: centre, radius and speed. */
const FLOCKS: readonly { at: Vec3; radius: number; speed: number; birds: number }[] = [
  { at: [-18, 12, 8], radius: 9, speed: 0.22, birds: 4 },
  { at: [16, 15, -8], radius: 12, speed: -0.17, birds: 4 },
  { at: [2, 24, -30], radius: 16, speed: 0.13, birds: 5 },
];

function Gull({ flock, index }: { flock: (typeof FLOCKS)[number]; index: number }) {
  const bird = useRef<ThreeGroup>(null);
  const wings = useRef<(ThreeGroup | null)[]>([]);
  const moving = useMoving();

  useFrame(({ clock }) => {
    const time = moving ? clock.elapsedTime : 0;
    const angle = (index / flock.birds) * Math.PI * 2 + index * 0.4 + time * flock.speed;
    const radius = flock.radius * (1 + (index % 3) * 0.14);
    bird.current!.position.set(
      flock.at[0] + Math.cos(angle) * radius,
      flock.at[1] + (index % 2) * 1.1 + Math.sin(time * 0.7 + index) * 0.5,
      flock.at[2] + Math.sin(angle) * radius,
    );
    // The body lies along x, pointing the way it flies.
    bird.current!.rotation.y = -angle - (Math.PI / 2) * Math.sign(flock.speed);
    const flap = Math.sin(time * 6 + index * 2) * 0.45 + 0.15;
    wings.current.forEach((wing, side) => {
      if (wing) wing.rotation.x = (side ? 1 : -1) * flap;
    });
  });

  return (
    <group ref={bird}>
      <Ball r={0.28} scale={[1.7, 0.8, 0.8]} color="#ffffff" />
      <Ball r={0.15} at={[0.44, 0.12, 0]} color="#ffffff" />
      <Ball r={0.07} scale={[2, 0.8, 0.8]} at={[0.62, 0.1, 0]} color="#f3a93b" />
      {[-1, 1].map((side, i) => (
        <group key={side} ref={(wing) => void (wings.current[i] = wing)}>
          <Box size={[0.34, 0.07, 0.85]} at={[0, 0.05, side * 0.55]} color="#f1f5f8" radius={0.03} />
          <Box size={[0.24, 0.07, 0.3]} at={[-0.05, 0.05, side * 1.08]} color="#8fa3b0" radius={0.03} />
        </group>
      ))}
    </group>
  );
}

const PUFFS = 7;
const smokeMaterial = new MeshStandardMaterial({ color: '#ffffff', roughness: 1, transparent: true, opacity: 0.45, depthWrite: false });

/** Puffs rising from the restaurant oven and some of the houses. */
function Smoke() {
  const sources = useMemo(() => {
    const [x, y, z] = LOTS.restaurant.at;
    return [
      { at: [x + 2.04, y + 6.8, z - 2.52] as Vec3, size: 0.42 },
      ...planTown()
        .houses.filter(({ smoking }) => smoking)
        .map((house) => ({ at: chimneyTop(house), size: 0.2 })),
    ];
  }, []);
  const ref = useRef<InstancedMesh>(null);
  const dummy = useMemo(() => new Object3D(), []);
  const moving = useMoving();

  const place = (time: number) => {
    const mesh = ref.current!;
    sources.forEach(({ at, size }, source) => {
      for (let i = 0; i < PUFFS; i += 1) {
        const age = (time * 0.22 + i / PUFFS + source * 0.37) % 1;
        dummy.position.set(at[0] + age * age * size * 5, at[1] + age * size * 5, at[2]);
        // Each puff swells, then shrinks away.
        dummy.scale.setScalar(size * (0.3 + age * 0.8) * Math.min(1, (1 - age) * 3));
        dummy.updateMatrix();
        mesh.setMatrixAt(source * PUFFS + i, dummy.matrix);
      }
    });
    mesh.instanceMatrix.needsUpdate = true;
  };

  useLayoutEffect(() => {
    place(0);
    ref.current!.computeBoundingSphere();
  });
  useFrame(({ clock }) => place(moving ? clock.elapsedTime : 0));

  return <instancedMesh ref={ref} args={[sphere(), smokeMaterial, sources.length * PUFFS]} frustumCulled={false} />;
}

export default function Ambient() {
  return (
    <group>
      {FLOCKS.flatMap((flock, f) =>
        Array.from({ length: flock.birds }, (_, i) => <Gull key={`${f}:${i}`} flock={flock} index={i} />),
      )}
      <Smoke />
    </group>
  );
}
