import { useEffect, useMemo, useRef, useState } from 'react';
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
  type PiggieActivity,
} from './behavior';
import { createHerdClock } from './clock';
import { HERD_SEED, herdFrame } from './frame';
import Piggie from './Piggie';
import { herdState } from './state';

/** Parsed once so a malformed Herd fails the build. */
const HERD = herdSchema.parse(herdData);

/** Lifts a scale-1 Piggie so its feet rest on the bedding. */
const STAND_Y = 0.72;

interface ShownPose {
  scale: number;
  animate: boolean;
  headings: readonly [number, number];
  activities: readonly [PiggieActivity, PiggieActivity];
}

function planFor(floor: CageFloorSize): HerdPlan | null {
  try {
    return planHerd(HERD_SEED, floor);
  } catch {
    return null;
  }
}

function standOnBedding(
  position: readonly [number, number, number],
  scale: number,
): [number, number, number] {
  return [position[0], position[1] + STAND_Y * scale, position[2]];
}

function shownFrom(
  piggies: readonly [{ heading: number; activity: PiggieActivity }, { heading: number; activity: PiggieActivity }],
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

function snapshot(floor: CageFloorSize, scale: number, piggies: HerdFrame['piggies']): HerdFrame {
  return { floor: { width: floor.width, depth: floor.depth }, scale, piggies };
}

/** The two Piggies on the Cage Floor, with a thin bedding strip under them. */
const CageFloorHerd: ComponentType<HerdProps> = ({ floor, motion, inView, onStateChange }) => {
  const plan = useMemo(() => planFor(floor), [floor.width, floor.depth]);
  const herdClock = useRef(createHerdClock());
  const visit = useRef({ arrivedAt: null as number | null, hasPaused: false, seenInView: false });
  const lastState = useRef<HerdState | null>(null);
  const lastWall = useRef(0);
  const displayed = useRef<HerdFrame | null>(null);
  const leftSpot = useRef<[number, number, number]>([0, STAND_Y, 0]);
  const rightSpot = useRef<[number, number, number]>([0, STAND_Y, 0]);

  const [shown, setShown] = useState<ShownPose | null>(() => {
    if (!plan) return null;
    const initial = herdFrame(plan, 0, motion);
    leftSpot.current = standOnBedding(initial.piggies[0].position, initial.scale);
    rightSpot.current = standOnBedding(initial.piggies[1].position, initial.scale);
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
    let piggies = mapped.piggies;
    let scale = mapped.scale;
    const previous = displayed.current;
    const floorChanged = previous !== null
      && (previous.floor.width !== floor.width || previous.floor.depth !== floor.depth);

    if (motion && previous && (floorChanged || previous.targets)) {
      const resized = resizeFloor(previous, floor, plan.at(seconds), frameSeconds);
      piggies = [
        { ...resized.piggies[0], pose: null },
        { ...resized.piggies[1], pose: null },
      ];
      scale = resized.scale;
      displayed.current = resized;
    } else {
      displayed.current = snapshot(floor, scale, [
        { position: piggies[0].position, heading: piggies[0].heading, activity: piggies[0].activity },
        { position: piggies[1].position, heading: piggies[1].heading, activity: piggies[1].activity },
      ]);
    }

    leftSpot.current[0] = piggies[0].position[0];
    leftSpot.current[1] = piggies[0].position[1] + STAND_Y * scale;
    leftSpot.current[2] = piggies[0].position[2];
    rightSpot.current[0] = piggies[1].position[0];
    rightSpot.current[1] = piggies[1].position[1] + STAND_Y * scale;
    rightSpot.current[2] = piggies[1].position[2];

    const nextShown = shownFrom(piggies, scale, mapped.animate);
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
          coat={piggie.coat}
          activity={shown.activities[index]}
          position={index === 0 ? leftSpot.current : rightSpot.current}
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
