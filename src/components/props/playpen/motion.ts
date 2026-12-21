import type { Group, Object3D } from 'three';
import { BALL_ROLL_RADIUS } from './model';

export interface PlaypenPose {
  readonly roll: number;
  readonly rotationX: number;
}

export const NEUTRAL: PlaypenPose = Object.freeze({ roll: 0, rotationX: 0 });

const CYCLE = 4;
const ROLL = 0.06;

/** Returns a repeatable 4-second roll toward the tunnel mouth and back, with rotation matching distance. */
export function pose(seconds: number, seed: number): PlaypenPose {
  const roll = ROLL * (Math.cos(seconds / CYCLE * Math.PI * 2 + seed) - 1) / 2;
  return { roll, rotationX: roll / BALL_ROLL_RADIUS };
}

function restZ(ball: Object3D): number {
  if (typeof ball.userData.restZ !== 'number') ball.userData.restZ = ball.position.z;
  return ball.userData.restZ;
}

/** Applies an absolute ball roll; the stage owns the enclosing pop-up transform. */
export function applyPose(group: Group, current: PlaypenPose): void {
  const ball = group.getObjectByName('ball');
  if (!ball) return;
  ball.position.z = restZ(ball) + current.roll;
  ball.rotation.x = current.rotationX;
}
