import { useRef, type ReactNode } from 'react';
import { useFrame } from '@react-three/fiber';
import { MathUtils, type Group as ThreeGroup } from 'three';
import { Box, Group, type Vec3 } from '../models/kit';
import { useMoving } from '../moving';
import type { Selection } from '../room/items';
import { reading } from '../room/reading';
import { STEPS, pack, type Packing } from './packing';

const [WIDTH, HEIGHT, DEPTH] = [1.3, 0.56, 0.86];
const LID = HEIGHT * 0.4;
const TRAY = HEIGHT - LID;
const STRAP = 0.4;
const LEATHER = '#a9683c';
const DARK = '#5b3521';
const LINING = '#fbe9c8';
const BRASS = '#e0a93b';

/** How far back the lid swings. */
const SWING = 1.75;

interface Props extends Selection {
  /** The ids of the roles, in order, and what is inside for each, standing on y = 0. */
  contents: readonly { id: string; model: ReactNode }[];
  at: Vec3;
  /** Which way it faces. */
  turn: number;
}

/** One old suitcase. Opening a role swings the lid back where it stands and raises that role's object. */
export default function Suitcase({ contents, at, turn, ...props }: Props) {
  const body = useRef<ThreeGroup>(null);
  const lid = useRef<ThreeGroup>(null);
  const inside = useRef<ThreeGroup>(null);
  const packing = useRef<Packing>({ progress: 0, role: null });
  const lift = useRef(0);
  const moving = useMoving();
  const open = contents.find(({ id }) => id === props.open)?.id ?? null;
  // Clicked while it is shut, it opens the first role.
  const target = open ?? contents[0].id;
  const lit = open === null && props.focus === target;

  useFrame((_, delta) => {
    packing.current = pack(packing.current, open, delta, moving);
    const { progress, role } = packing.current;
    const step = ([from, to]: readonly [number, number]) => MathUtils.smoothstep(progress, from, to);

    lift.current = moving ? MathUtils.damp(lift.current, lit ? 0.08 : 0, 9, delta) : 0;
    body.current!.position.y = lift.current;
    lid.current!.rotation.x = -SWING * step(STEPS.lid);

    const risen = step(STEPS.rise);
    const model = inside.current!;
    model.visible = risen > 0;
    model.children.forEach((child, i) => {
      child.visible = contents[i].id === role;
    });
    // Springs up a little too far, then settles.
    const pop = risen + Math.sin(risen * Math.PI) * 0.18;
    model.position.set(0, 0.06 + pop * HEIGHT * 0.75, risen * 0.12);
    // Small enough to pack flat, and full size once it is out.
    model.scale.setScalar(0.3 + pop * 0.7);
  });

  return (
    <Group at={at} turn={[0, turn, 0]}>
      <group ref={body} {...reading(target, props)}>
        <Box size={[WIDTH, TRAY, DEPTH]} at={[0, TRAY / 2, 0]} color={LEATHER} radius={0.08} />
        <Box size={[WIDTH - 0.12, 0.02, DEPTH - 0.12]} at={[0, TRAY, 0]} color={LINING} radius={0.01} />
        <group ref={lid} position={[0, TRAY, -DEPTH / 2 + 0.02]}>
          <Group at={[0, 0, DEPTH / 2 - 0.02]}>
            <Box size={[WIDTH, LID, DEPTH]} at={[0, LID / 2 + 0.005, 0]} color={LEATHER} radius={0.08} />
            <Box size={[WIDTH - 0.12, 0.02, DEPTH - 0.12]} color={LINING} radius={0.01} />
            {[-STRAP, STRAP].map((x) => (
              <Box key={x} size={[0.11, LID + 0.02, DEPTH + 0.03]} at={[x, LID / 2 + 0.01, 0]} color={DARK} radius={0.03} />
            ))}
          </Group>
        </group>
        {[-STRAP, STRAP].map((x) => (
          <Group key={x}>
            <Box size={[0.11, TRAY, 0.04]} at={[x, TRAY / 2, DEPTH / 2]} color={DARK} radius={0.02} />
            <Box size={[0.15, 0.11, 0.06]} at={[x, TRAY - 0.03, DEPTH / 2 + 0.015]} color={BRASS} radius={0.02} />
          </Group>
        ))}
        {[-0.14, 0.14].map((x) => (
          <Box key={x} size={[0.06, 0.06, 0.12]} at={[x, TRAY * 0.55, DEPTH / 2 + 0.04]} color={BRASS} radius={0.02} />
        ))}
        <Box size={[0.36, 0.07, 0.07]} at={[0, TRAY * 0.55, DEPTH / 2 + 0.11]} color={DARK} radius={0.03} />
        <group ref={inside} visible={false}>
          {contents.map(({ id, model }) => (
            <group key={id}>{model}</group>
          ))}
        </group>
      </group>
    </Group>
  );
}
