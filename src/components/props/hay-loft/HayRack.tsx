import { useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import type { CagePropProps } from '../../stage/contracts';
import { createModel } from './model';
import { NEUTRAL, applyPose, pose } from './motion';

/** Draws the Hay Loft Cage Prop, keeping its hay still whenever motion or visibility is off. */
export default function HayRack({ motion, shown }: CagePropProps) {
  const group = useMemo(() => createModel(), []);
  useFrame(({ clock }) => {
    applyPose(group, motion && shown ? pose(clock.getElapsedTime(), 0) : NEUTRAL);
  });
  return <primitive object={group} />;
}
