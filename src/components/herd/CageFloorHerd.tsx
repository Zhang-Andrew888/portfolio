import { useEffect, useMemo, useRef, useState } from 'react';
import { MOCHI_FEATURES, type MochiFeatures } from '../mochi/features';
import type { Mochi, MochiActivity } from '../mochi/rig';
import { useFrame } from '@react-three/fiber';
import type { ComponentType } from 'react';
import herdData from '../../data/herd.json';
import { herdSchema } from '../../content/schemas';
import { palette } from '../props/palette';
import type { CageFloorSize, HerdProps, HerdState } from '../stage/contracts';
import {
  planHerd,
  resizeFloor,
  type HerdFrame,
  type HerdPlan,
} from './behavior';
import { createHerdClock } from './clock';
import { HERD_SEED, herdFrame } from './frame';
import Piggie from './Piggie';
import { herdState } from './state';
import { useVisitorPlay } from './useVisitorPlay';

/** Parsed once so a malformed Herd fails the build. */
const HERD = herdSchema.parse(herdData);

interface ShownPose {
  scale: number;
  animate: boolean;
  headings: readonly [number, number];
  activities: readonly [MochiActivity, MochiActivity];
}

function planFor(floor: CageFloorSize): HerdPlan | null {
  try {
    return planHerd(HERD_SEED, floor);
  } catch {
    return null;
  }
}

type Spot = [number, number, number];

/** Moves the spots in place to where the Piggies stand on the bedding. */
function standOnBedding(
  spots: readonly [Spot, Spot],
  piggies: readonly [{ position: Readonly<Spot> }, { position: Readonly<Spot> }],
) {
  spots.forEach((spot, index) => {
    const [x, y, z] = piggies[index].position;
    spot[0] = x;
    spot[1] = y;
    spot[2] = z;
  });
}

function shownFrom(
  piggies: readonly [{ heading: number; activity: MochiActivity }, { heading: number; activity: MochiActivity }],
  scale: number,
  animate: boolean,
): ShownPose {
  return {
    scale,
    animate,
    headings: [piggies[0].heading, piggies[1].heading],
    activities: [piggies[0].activity, piggies[1].activity],
  };
}

function sameShown(left: ShownPose, right: ShownPose): boolean {
  return left.scale === right.scale
    && left.animate === right.animate
    && left.headings[0] === right.headings[0]
    && left.headings[1] === right.headings[1]
    && left.activities[0] === right.activities[0]
    && left.activities[1] === right.activities[1];
}

/** The two Piggies on the Cage Floor, with a thin bedding strip under them. */
const CageFloorHerd: ComponentType<HerdProps & { features?: Readonly<MochiFeatures> }> = ({
  floor, motion, inView, onStateChange, host, wake, features = MOCHI_FEATURES,
}) => {
  const plan = useMemo(() => planFor(floor), [floor.width, floor.depth]);
  const herdClock = useRef(createHerdClock());
  const visit = useRef({ arrivedAt: null as number | null, hasPaused: false, seenInView: false });
  const lastState = useRef<HerdState | null>(null);
  const lastWall = useRef(0);
  const displayed = useRef<HerdFrame | null>(null);
  const spots = useRef<[Spot, Spot]>([[0, 0, 0], [0, 0, 0]]);
  const models = useRef<[Mochi | null, Mochi | null]>([null, null]);
  const play = useVisitorPlay({
    features, host, wake, floor, motion, models, spots: spots.current,
    scale: () => displayed.current?.scale ?? 0,
    coats: [HERD[0].coat, HERD[1].coat],
  });

  const [shown, setShown] = useState<ShownPose | null>(() => {
    if (!plan) return null;
    const initial = herdFrame(plan, 0, motion);
    standOnBedding(spots.current, initial.piggies);
    return shownFrom(initial.piggies, initial.scale, initial.animate);
  });

  const report = (state: HerdState) => {
    if (lastState.current === state) return;
    lastState.current = state;
    onStateChange(state);
  };

  const readVisit = (now: number) => {
    const seconds = herdClock.current.at(now, inView);
    if (inView && visit.current.arrivedAt === null) visit.current.arrivedAt = seconds;
    if (!inView && visit.current.seenInView) visit.current.hasPaused = true;
    if (inView) visit.current.seenInView = true;
    return {
      seconds,
      state: herdState({
        motion,
        inView,
        arrivedAt: visit.current.arrivedAt,
        now: seconds,
        hasPaused: visit.current.hasPaused,
      }),
    };
  };

  const applyFrame = (seconds: number, frameSeconds: number) => {
    if (!plan) return;
    const mapped = herdFrame(plan, seconds, motion);
    let piggies: HerdFrame['piggies'] = mapped.piggies;
    let scale = mapped.scale;
    const previous = displayed.current;
    const floorChanged = previous !== null
      && (previous.floor.width !== floor.width || previous.floor.depth !== floor.depth);

    if (motion && previous && (floorChanged || previous.targets)) {
      const resized = resizeFloor(previous, floor, plan.at(seconds), frameSeconds);
      piggies = resized.piggies;
      scale = resized.scale;
      displayed.current = resized;
    } else {
      displayed.current = { floor: { width: floor.width, depth: floor.depth }, scale, piggies };
    }

    const played = play.overlay(piggies, scale, frameSeconds);
    standOnBedding(spots.current, played);

    const nextShown = shownFrom(played, scale, mapped.animate);
    setShown((current) => (current && sameShown(current, nextShown) ? current : nextShown));
  };

  useEffect(() => {
    const { seconds, state } = readVisit(lastWall.current);
    applyFrame(seconds, 0);
    report(state);
  }, [floor.width, floor.depth, motion, inView, onStateChange, plan]);

  useFrame(({ clock }, delta) => {
    lastWall.current = clock.elapsedTime;
    const { seconds, state } = readVisit(clock.elapsedTime);
    applyFrame(seconds, delta);
    report(state);
    if (play.busy()) wake?.();
  }, -1);

  const beddingWidth = Number.isFinite(floor.width) ? Math.max(0, floor.width) : 0;
  const beddingDepth = Number.isFinite(floor.depth) ? Math.max(0, floor.depth) : 0;

  return (
    <group>
      {beddingWidth > 0 && beddingDepth > 0 && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
          <planeGeometry args={[beddingWidth, beddingDepth]} />
          <meshStandardMaterial color={palette.bedding} roughness={0.95} />
        </mesh>
      )}
      {plan && shown && HERD.map((piggie, index) => (
        <Piggie
          key={piggie.id}
          coat={play.coats[index]}
          ref={(mochi) => { models.current[index] = mochi; }}
          activity={shown.activities[index]}
          position={spots.current[index]}
          heading={shown.headings[index]}
          scale={shown.scale}
          seed={index * 2.1}
          animate={shown.animate}
        />
      ))}
    </group>
  );
};

export default CageFloorHerd;
