import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Group } from 'three';
import { PROP_FOV, SLOT_ASPECTS, fitsSlot } from '../../stage/framing';
import { CAGE_PROPS } from '../registry';
import TunnelAndBall, { PLAYPEN_SEED, poseFor } from './TunnelAndBall';
import interests from './index';
import { NEUTRAL, pose } from './motion';

const frameCallbacks: Array<(state: { clock: { elapsedTime: number } }) => void> = [];
let memoized: Group | undefined;

vi.mock('@react-three/fiber', () => ({
  useFrame: (callback: (state: { clock: { elapsedTime: number } }) => void) => {
    frameCallbacks.push(callback);
  },
}));

vi.mock('react', async (importOriginal) => {
  const actual = await importOriginal<typeof import('react')>();
  return {
    ...actual,
    useMemo: <T,>(factory: () => T) => {
      if (memoized === undefined) memoized = factory() as Group;
      return memoized as T;
    },
  };
});

function ballOf(playpen: Group) {
  return playpen.getObjectByName('ball')!;
}

function mount(motion: boolean, shown: boolean) {
  frameCallbacks.length = 0;
  const rendered = TunnelAndBall({ motion, shown }) as { props: { object: Group } };
  return { playpen: rendered.props.object, frame: frameCallbacks[0] };
}

describe('Playpen Cage Prop registration', () => {
  it('is registered for the interests Section as TunnelAndBall', () => {
    expect(CAGE_PROPS.interests).toBe(interests);
    expect(interests.id).toBe('interests');
    expect(CAGE_PROPS.interests.Component).toBe(TunnelAndBall);
  });

  it.each(Object.entries(SLOT_ASPECTS))('framing shows the whole unit box in the %s slot', (_slot, aspect) => {
    expect(fitsSlot(interests.framing, aspect, PROP_FOV)).toBe(true);
  });
});

describe('Playpen Cage Prop pose choice', () => {
  it('shows NEUTRAL when motion is false, whether or not it is shown', () => {
    expect(poseFor(false, true, 1.3)).toBe(NEUTRAL);
    expect(poseFor(false, false, 1.3)).toBe(NEUTRAL);
  });

  it('shows NEUTRAL while the slot is not shown', () => {
    expect(poseFor(true, false, 1.3)).toBe(NEUTRAL);
  });

  it('rolls the ball when motion is on and the slot is shown', () => {
    expect(poseFor(true, true, 1.3)).toEqual(pose(1.3, PLAYPEN_SEED));
  });
});

describe('Playpen Cage Prop frame callback', () => {
  beforeEach(() => {
    memoized = undefined;
    frameCallbacks.length = 0;
  });

  it('rolls the ball on a frame when motion is on and the slot is shown', () => {
    const { playpen, frame } = mount(true, true);
    const restZ = ballOf(playpen).position.z;
    frame({ clock: { elapsedTime: 1.3 } });
    const rolled = pose(1.3, PLAYPEN_SEED);
    expect(ballOf(playpen).position.z).toBeCloseTo(restZ + rolled.roll, 8);
    expect(ballOf(playpen).rotation.x).toBeCloseTo(rolled.rotationX, 8);
    expect(ballOf(playpen).position.z).not.toBeCloseTo(restZ, 8);
  });

  it('keeps the ball in NEUTRAL on a frame when motion is false', () => {
    const { playpen, frame } = mount(false, true);
    const restZ = ballOf(playpen).position.z;
    frame({ clock: { elapsedTime: 1.3 } });
    expect(ballOf(playpen).position.z).toBeCloseTo(restZ, 8);
    expect(ballOf(playpen).rotation.x).toBeCloseTo(0, 8);
  });

  it('keeps the ball in NEUTRAL on a frame while the slot is not shown', () => {
    const { playpen, frame } = mount(true, false);
    const restZ = ballOf(playpen).position.z;
    frame({ clock: { elapsedTime: 1.3 } });
    expect(ballOf(playpen).position.z).toBeCloseTo(restZ, 8);
    expect(ballOf(playpen).rotation.x).toBeCloseTo(0, 8);
  });

  it('restores the ball to NEUTRAL when a later frame turns motion off', () => {
    const shown = mount(true, true);
    const restZ = ballOf(shown.playpen).position.z;
    shown.frame({ clock: { elapsedTime: 1.3 } });
    expect(ballOf(shown.playpen).position.z).not.toBeCloseTo(restZ, 8);

    const resting = mount(false, true);
    expect(resting.playpen).toBe(shown.playpen);
    resting.frame({ clock: { elapsedTime: 1.3 } });
    expect(ballOf(resting.playpen).position.z).toBeCloseTo(restZ, 8);
    expect(ballOf(resting.playpen).rotation.x).toBeCloseTo(0, 8);
  });

  it('restores the ball to NEUTRAL when a later frame hides the slot', () => {
    const shown = mount(true, true);
    const restZ = ballOf(shown.playpen).position.z;
    shown.frame({ clock: { elapsedTime: 1.3 } });
    expect(ballOf(shown.playpen).position.z).not.toBeCloseTo(restZ, 8);

    const hidden = mount(true, false);
    expect(hidden.playpen).toBe(shown.playpen);
    hidden.frame({ clock: { elapsedTime: 1.3 } });
    expect(ballOf(hidden.playpen).position.z).toBeCloseTo(restZ, 8);
    expect(ballOf(hidden.playpen).rotation.x).toBeCloseTo(0, 8);
  });
});
