import { useLayoutEffect, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { Mesh } from 'three';
import type { CoatId } from '../../mochi/coats';
import { createMochi } from '../../mochi/rig';
import { useMoving } from '../moving';
import { stroll, type Route } from './stroll';
import { LOTS } from './town-plan';
import type { Vec3 } from './kit';

/** Lighter than the home page's guinea pigs, since these are seen from further away. */
const DETAIL = { step: 0.085, hairs: 6_000 };

export interface Resident extends Route {
  coat: CoatId;
  scale: number;
}

/** A spot in a lot's paved front, `z` units in front of its middle. */
function at(lot: keyof typeof LOTS, x: number, z: number): Vec3 {
  const [lx, ly, lz] = LOTS[lot].at;
  return [lx + x, ly + 0.06, lz + z];
}

const RESIDENTS: readonly Resident[] = [
  { coat: 'original', scale: 0.36, from: at('library', -0.6, 1), to: at('library', 1, 1.2), rest: 4, pastime: 'idle' },
  { coat: 'tortoiseshell-white', scale: 0.36, from: at('library', 0.2, 2.7), to: at('library', 3.6, 2.9), rest: 3, pastime: 'munch', offset: 2 },
  { coat: 'cream', scale: 0.33, from: at('library', -3.2, 3.4), to: at('library', -1.4, 4), rest: 5, pastime: 'munch', offset: 7 },
  { coat: 'chocolate-dutch', scale: 0.33, from: at('library', 3.3, 0.8), to: at('library', 1.8, 0.6), rest: 6, pastime: 'idle', offset: 4 },
  { coat: 'golden-agouti', scale: 0.3, from: at('library', -1.1, 2.3), to: at('library', -1.1, 2.3), rest: 9, pastime: 'nap' },
  { coat: 'black-dutch', scale: 0.55, from: at('restaurant', -3, 4.3), to: at('restaurant', 2.5, 4.5), rest: 4, pastime: 'munch' },
  { coat: 'red', scale: 0.55, from: at('workstation', -3, 2.6), to: at('workstation', 2.6, 2.8), rest: 3, pastime: 'idle', offset: 5 },
  { coat: 'silver-agouti', scale: 0.55, from: at('postOffice', -3.4, 3), to: at('postOffice', 1.4, 3.2), rest: 5, pastime: 'idle', offset: 3 },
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

  return <primitive object={mochi.root} />;
}

export default function GuineaPigs() {
  return RESIDENTS.map((resident, i) => <GuineaPig key={resident.coat} resident={resident} seed={i + 1} />);
}
