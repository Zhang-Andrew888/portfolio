import type { PiggieActivity } from './behavior';

/** The small, local movements of a Piggie, independent of its Cage Floor position. */
export interface IdlePose {
  /** Scale of the body along its height; 1 is at rest. */
  breath: number;
  /** Outward tilt of each ear in radians; 0 is at rest. */
  leftEar: number;
  rightEar: number;
  eyeHeight: number;
  /** Vertical offset of the body and head, leaving the feet on the floor. */
  bodyY: number;
  /** Downward head tilt in radians. */
  headDip: number;
}

export const REST_POSE: IdlePose = {
  breath: 1, leftEar: 0, rightEar: 0, eyeHeight: 1, bodyY: 0, headDip: 0,
};

const BREATH_SECONDS = 3.2;
const BREATH_DEPTH = 0.025;
const TWITCH_EVERY_SECONDS = 6.5;
const TWITCH_SECONDS = 0.4;
const TWITCH_ANGLE = 0.4;

/**
 * A gentle idle: slow breathing and an occasional ear twitch, alternating ears. `seed` offsets a
 * Piggie in time so the Herd does not breathe and twitch in unison. Pure and repeatable.
 */
export function idlePose(seconds: number, seed: number): IdlePose {
  const time = seconds + seed;
  const breath = 1 + BREATH_DEPTH * Math.sin((2 * Math.PI * time) / BREATH_SECONDS);

  const cycle = Math.floor(time / TWITCH_EVERY_SECONDS);
  const progress = (time - cycle * TWITCH_EVERY_SECONDS) / TWITCH_SECONDS;
  const twitch =
    progress < 1 ? TWITCH_ANGLE * Math.sin(progress * 4 * Math.PI) * (1 - progress) : 0;
  const leftTwitches = cycle % 2 === 0;

  return {
    ...REST_POSE, breath, leftEar: leftTwitches ? twitch : 0, rightEar: leftTwitches ? 0 : twitch,
  };
}

/** Repeatable, continuous local poses that keep every activity within the Piggie's bounds. */
export function activityPose(activity: PiggieActivity, seconds: number, seed: number): IdlePose {
  const time = seconds + seed;
  if (activity === 'nap') {
    return {
      ...REST_POSE,
      breath: 1 + BREATH_DEPTH * Math.sin((2 * Math.PI * time) / (BREATH_SECONDS * 1.8)),
      bodyY: -0.08,
      eyeHeight: 0.08,
    };
  }

  const pose = idlePose(seconds, seed);
  if (activity === 'walk') {
    return { ...pose, bodyY: 0.025 * Math.sin((2 * Math.PI * time) / 0.6) };
  }
  if (activity === 'munch') {
    const phase = ((time % 4) + 4) % 4;
    // Three smooth dips, followed by a quiet pause before the next mouthful.
    return { ...pose, headDip: phase < 2.4 ? 0.18 * Math.sin((Math.PI * phase) / 0.8) ** 2 : 0 };
  }
  return pose;
}
