import { useLayoutEffect, useMemo } from 'react';
import { createPortal, useFrame } from '@react-three/fiber';
import { Mesh } from 'three';
import type { CoatId } from '../../mochi/coats';
import { createMochi } from '../../mochi/rig';
import { useMoving } from '../moving';
import { Envelope } from './Post';
import { stroll, type Route } from './stroll';
import { LOTS } from './town-plan';
import { Group, type Vec3 } from './kit';

/** Lighter than the home page's guinea pigs, since these are seen from further away. */
const DETAIL = { step: 0.085, hairs: 6_000 };

export interface Resident extends Route {
  coat: CoatId;
  scale: number;
  /** Holds a letter in its mouth. */
  letter?: boolean;
}

/** A spot in a lot's paved front, `z` units in front of its middle, or up on a stool. */
function at(lot: keyof typeof LOTS, x: number, z: number, y = 0.06): Vec3 {
  const [lx, ly, lz] = LOTS[lot].at;
  return [lx + x, ly + y, lz + z];
}

const RESIDENTS: readonly Resident[] = [
  { coat: 'original', scale: 0.36, from: at('library', -0.6, 1), to: at('library', 1, 1.2), rest: 4, pastime: 'idle' },
  { coat: 'tortoiseshell-white', scale: 0.36, from: at('library', 0.2, 2.7), to: at('library', 3.6, 2.9), rest: 3, pastime: 'munch', offset: 2 },
  { coat: 'cream', scale: 0.33, from: at('library', -3.2, 3.4), to: at('library', -1.4, 4), rest: 5, pastime: 'munch', offset: 7 },
  { coat: 'chocolate-dutch', scale: 0.33, from: at('library', 3.3, 0.8), to: at('library', 1.8, 0.6), rest: 6, pastime: 'idle', offset: 4 },
  { coat: 'golden-agouti', scale: 0.3, from: at('library', -1.1, 2.3), to: at('library', -1.1, 2.3), rest: 9, pastime: 'nap' },
  { coat: 'black-dutch', scale: 0.5, from: at('restaurant', -4, 4), to: at('restaurant', -1, 3.6), rest: 5, pastime: 'idle' },
  { coat: 'chocolate', scale: 0.33, from: at('restaurant', -5.27, 1.84, 0.55), to: at('restaurant', -5.27, 1.84, 0.55), rest: 9, pastime: 'munch', facing: 0.4 },
  { coat: 'cream', scale: 0.33, from: at('restaurant', 5.72, 1.42, 0.55), to: at('restaurant', 5.72, 1.42, 0.55), rest: 9, pastime: 'munch', facing: Math.PI - 0.4, offset: 5 },
  { coat: 'red', scale: 0.55, from: at('workstation', -1.6, 2.3), to: at('workstation', 1.4, 2.5), rest: 3, pastime: 'idle', offset: 5 },
  { coat: 'silver-agouti', scale: 0.5, from: at('postOffice', -2.3, 4.2), to: at('postOffice', -0.7, 4.3), rest: 4, pastime: 'idle', offset: 3, letter: true },
  { coat: 'tortoiseshell-white', scale: 0.42, from: at('postOffice', 4.2, 3.6), to: at('postOffice', 2, 4), rest: 5, pastime: 'idle', offset: 6, letter: true },
  { coat: 'golden-agouti', scale: 0.4, from: at('postOffice', -3.3, 0.82, 0.66), to: at('postOffice', -3.3, 0.82, 0.66), rest: 9, pastime: 'nap', facing: -0.5 },
];

export function GuineaPig({ resident, seed }: { resident: Resident; seed: number }) {
  const moving = useMoving();
  const mochi = useMemo(() => {
    const result = createMochi({ coat: resident.coat, seed, detail: DETAIL });
    result.root.traverse((child) => {
      if (child instanceof Mesh) child.castShadow = true;
    });
    result.setPixelsPerUnit(60);
    return result;
  }, [resident.coat, seed]);
  useLayoutEffect(() => () => mochi.dispose(), [mochi]);

  useFrame(({ clock }) => {
    const time = moving ? clock.elapsedTime : 0;
    mochi.update({ time, ...stroll(resident, time), scale: resident.scale, animate: moving });
  });

  const head = useMemo(() => mochi.root.getObjectByName('head')!, [mochi]);
  return (
    <>
      <primitive object={mochi.root} />
      {resident.letter &&
        createPortal(
          <Group at={[0.2, -0.46, 1.8]} turn={[0, 1.1, 0]}>
            <Envelope size={[1.5, 0.95]} />
          </Group>,
          head,
        )}
    </>
  );
}

export default function GuineaPigs() {
  return RESIDENTS.map((resident, i) => <GuineaPig key={i} resident={resident} seed={i + 1} />);
}
