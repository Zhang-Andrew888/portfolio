import { useImperativeHandle, useLayoutEffect, useMemo, type Ref } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import type { CoatId } from '../mochi/coats';
import { createMochi, type Mochi, type MochiActivity } from '../mochi/rig';
import { FLOOR_VIEW_HEIGHT } from '../stage/floor';

interface PiggieProps {
  coat: CoatId;
  activity: MochiActivity;
  position?: readonly [number, number, number];
  /** Turns the Piggie around the vertical axis, in radians; 0 faces +x. */
  heading?: number;
  scale?: number;
  /** Offsets the idle animation in time so Piggies do not move in unison. */
  seed?: number;
  /** When false the Piggie holds its rest pose and nothing moves. */
  animate: boolean;
  ref?: Ref<Mochi>;
}

/** A Mochi guinea pig standing on the Cage Floor. */
export default function Piggie({
  coat,
  activity,
  position = [0, 0, 0],
  heading = 0,
  scale = 1,
  seed = 0,
  animate,
  ref,
}: PiggieProps) {
  // The coat is applied by the effect below, so changing it does not rebuild the Piggie.
  const mochi = useMemo(() => createMochi({ coat, seed }), [seed]);
  const height = useThree((state) => state.size.height);

  useImperativeHandle(ref, () => mochi, [mochi]);
  useLayoutEffect(() => () => mochi.dispose(), [mochi]);
  useLayoutEffect(() => mochi.setCoat(coat), [mochi, coat]);
  useLayoutEffect(() => mochi.setPixelsPerUnit(height / FLOOR_VIEW_HEIGHT), [mochi, height]);

  useFrame(({ clock }) => {
    mochi.update({ time: clock.elapsedTime, activity, position, heading, scale, animate });
  });

  return <primitive object={mochi.root} />;
}
