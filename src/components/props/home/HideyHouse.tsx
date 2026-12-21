import { useFrame } from '@react-three/fiber';
import { useMemo } from 'react';
import type { CagePropProps } from '../../stage/contracts';
import { createModel } from './model';
import { NEUTRAL, applyPose, pose, type HomePose } from './motion';

/** Phase offset for the idle bob; fixed so the house always starts the same way. */
export const HOME_SEED = 0;

/** The bob when the Visitor allows motion and the slot is on show, the resting pose otherwise. */
export function poseFor(motion: boolean, shown: boolean, seconds: number): HomePose {
  return motion && shown ? pose(seconds, HOME_SEED) : NEUTRAL;
}

/** The Home Cage Prop: a wooden hidey house that bobs gently while shown. */
export default function HideyHouse({ motion, shown }: CagePropProps) {
  const house = useMemo(() => createModel(), []);

  useFrame(({ clock }) => {
    applyPose(house, poseFor(motion, shown, clock.elapsedTime));
  });

  return <primitive object={house} />;
}
