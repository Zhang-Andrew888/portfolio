/** The parts of a Piggie that move while it idles. */
export interface IdlePose {
  /** Scale of the body along its height; 1 is at rest. */
  breath: number;
  /** Outward tilt of each ear in radians; 0 is at rest. */
  leftEar: number;
  rightEar: number;
  eyeHeight: number;
}

export const REST_POSE: IdlePose = { breath: 1, leftEar: 0, rightEar: 0, eyeHeight: 1 };

const BREATH_SECONDS = 3.2;
const BREATH_DEPTH = 0.025;
const TWITCH_EVERY_SECONDS = 6.5;
const TWITCH_SECONDS = 0.4;
const TWITCH_ANGLE = 0.4;

/**
 * A gentle idle: slow breathing and an occasional ear twitch, alternating ears. `seed` offsets a
 * Piggie in time so the Herd does not breathe and twitch in unison. Pure and repeatable.
 */
export function idlePose(seconds: number, seed: number, night = false): IdlePose {
  const time = (seconds + seed) / (night ? 1.8 : 1);
  const breath = 1 + BREATH_DEPTH * Math.sin((2 * Math.PI * time) / BREATH_SECONDS);

  const cycle = Math.floor(time / TWITCH_EVERY_SECONDS);
  const progress = (time - cycle * TWITCH_EVERY_SECONDS) / TWITCH_SECONDS;
  const twitch =
    progress < 1 ? TWITCH_ANGLE * Math.sin(progress * 4 * Math.PI) * (1 - progress) : 0;
  const leftTwitches = cycle % 2 === 0;

  return { breath, leftEar: leftTwitches ? twitch : 0, rightEar: leftTwitches ? 0 : twitch, eyeHeight: night ? 0.48 : 1 };
}
