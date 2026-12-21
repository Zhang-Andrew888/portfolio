import { useFrame } from '@react-three/fiber';
import { useMemo } from 'react';
import type { CagePropProps } from '../../stage/contracts';
import { createModel } from './model';
import { NEUTRAL, applyPose, pose, type PlaypenPose } from './motion';

/** Phase offset for the idle roll; fixed so the ball always starts the same way. */
export const PLAYPEN_SEED = 0;

/** The roll when the Visitor allows motion and the slot is on show, the resting pose otherwise. */
export function poseFor(motion: boolean, shown: boolean, seconds: number): PlaypenPose {
  return motion && shown ? pose(seconds, PLAYPEN_SEED) : NEUTRAL;
}

/** The Playpen Cage Prop: a fabric tunnel and woven ball that rolls while shown. */
export default function TunnelAndBall({ motion, shown }: CagePropProps) {
  const playpen = useMemo(() => createModel(), []);

  useFrame(({ clock }) => {
    applyPose(playpen, poseFor(motion, shown, clock.elapsedTime));
  });

  return <primitive object={playpen} />;
}
