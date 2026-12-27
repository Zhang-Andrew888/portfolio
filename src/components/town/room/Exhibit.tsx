import { useEffect, useMemo, useRef, type ReactNode } from 'react';
import { useFrame } from '@react-three/fiber';
import { MathUtils, type Group as ThreeGroup } from 'three';
import { Box, Group, type Vec3 } from '../models/kit';
import { useMoving } from '../moving';
import type { Item, Selection } from './items';
import { reading } from './reading';
import { badge } from './textures';

interface Props extends Selection {
  id: Item;
  name: string;
  at: Vec3;
  scale: number;
  /** How far the model moves when it is opened, clear of the card below. */
  lift: Vec3;
  /** Set to false for a model that has its own way of opening. */
  turns?: boolean;
  plate: { size: readonly [number, number]; at: Vec3; turn?: Vec3; fill: string; ink: string; frame: string };
  /** What stays behind when the model lifts. */
  base?: ReactNode;
  children: ReactNode;
}

/** A model with a nameplate. Opening it lifts the model and turns it slowly, unless the model does something of its own. */
export default function Exhibit({ id, name, at, scale, lift, turns = true, plate, base, children, ...props }: Props) {
  const ref = useRef<ThreeGroup>(null);
  const moving = useMoving();
  const [width, height] = plate.size;
  const face = useMemo(() => badge(null, name, [width, height], plate.fill, plate.ink), [name, width, height, plate.fill, plate.ink]);
  useEffect(() => () => face.dispose(), [face]);
  const open = props.open === id;
  const lit = open || props.focus === id;

  useFrame((_, delta) => {
    const model = ref.current!;
    const ease = (from: number, to: number) => (moving ? MathUtils.damp(from, to, 9, delta) : to);
    model.position.set(
      ease(model.position.x, open ? lift[0] : 0),
      ease(model.position.y, open ? lift[1] : 0),
      ease(model.position.z, open ? lift[2] : 0),
    );
    model.scale.setScalar(ease(model.scale.x, scale * (lit ? 1.07 : 1)));
    if (open && moving && turns) model.rotation.y += delta * 0.6;
    else {
      // Back to the front by the shorter way round.
      const angle = MathUtils.euclideanModulo(model.rotation.y + Math.PI, Math.PI * 2) - Math.PI;
      model.rotation.y = ease(angle, 0);
    }
  });

  return (
    <Group at={at}>
      <group ref={ref} scale={scale}>
        {children}
      </group>
      <group {...reading(id, props)}>
        {/* Stays put while the model moves, so the pointer never loses it. */}
        <mesh position={[0, 0.6 * scale, 0]}>
          <boxGeometry args={[1.45 * scale, 1.3 * scale, 1.2 * scale]} />
          <meshBasicMaterial colorWrite={false} depthWrite={false} />
        </mesh>
        {base}
        <Group at={plate.at} turn={plate.turn}>
          <Box size={[width + 0.06, height + 0.06, 0.05]} color={plate.frame} />
          <mesh position={[0, 0, 0.027]}>
            <planeGeometry args={[width, height]} />
            <meshStandardMaterial map={face} emissive="#ffffff" emissiveMap={face} emissiveIntensity={lit ? 0.45 : 0.08} />
          </mesh>
        </Group>
      </group>
    </Group>
  );
}
