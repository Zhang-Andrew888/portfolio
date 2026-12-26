import { useFrame } from '@react-three/fiber';
import { useMemo } from 'react';
import type { CagePropProps } from '../../stage/contracts';
import { createModel } from './model';
import { NEUTRAL, applyPose, pose, type WheekPose } from './motion';

/** Phase offset for the idle flag wiggle; fixed so the mailbox always starts the same way. */
export const WHEEK_SEED = 0;

/** The wiggle when the Visitor allows motion and the slot is on show, the resting pose otherwise. */
export function poseFor(motion: boolean, shown: boolean, seconds: number): WheekPose {
  return motion && shown ? pose(seconds, WHEEK_SEED) : NEUTRAL;
}

/** The Wheek at Me Cage Prop: a little mailbox whose flag wiggles while shown. */
export default function Mailbox({ motion, shown }: CagePropProps) {
  const mailbox = useMemo(() => createModel(), []);

  useFrame(({ clock }) => {
    applyPose(mailbox, poseFor(motion, shown, clock.elapsedTime));
  });

  return <primitive object={mailbox} />;
}
