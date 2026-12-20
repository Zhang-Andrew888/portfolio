import { describe, expect, it } from 'vitest';
import { Box3, Group, Mesh, Vector3 } from 'three';
import { PROP_UNIT_BOX } from '../../stage/contracts';
import { createModel } from './model';
import { NEUTRAL, applyPose, pose } from './motion';

function meshBounds(root: Group): Box3 {
  const bounds = new Box3();
  const point = new Vector3();
  root.updateMatrixWorld(true);
  root.traverse((part) => {
    if (!(part instanceof Mesh)) return;
    const positions = part.geometry.attributes.position;
    for (let index = 0; index < positions.count; index++) {
      bounds.expandByPoint(point.fromBufferAttribute(positions, index).applyMatrix4(part.matrixWorld));
    }
  });
  return bounds;
}

const cycle = 4;
const frame = 1 / 60;

function ballState(playpen: ReturnType<typeof createModel>) {
  playpen.updateMatrixWorld(true);
  const ball = playpen.getObjectByName('ball')!;
  const box = meshBounds(ball as Group);
  return {
    ball,
    box,
    center: box.getCenter(new Vector3()),
    radius: box.getSize(new Vector3()).y / 2,
  };
}

describe('Playpen Cage Prop motion', () => {
  it.each([0, 1, -7, 42, 0.375])('stays inside the unit box for two cycles with seed %s', (seed) => {
    const playpen = createModel();
    const unit = new Box3(new Vector3(...PROP_UNIT_BOX.min), new Vector3(...PROP_UNIT_BOX.max));
    applyPose(playpen, NEUTRAL);
    expect(unit.containsBox(meshBounds(playpen))).toBe(true);
    const rest = ballState(playpen);
    const restZ = rest.ball.position.z;
    const tunnelBox = meshBounds(playpen.getObjectByName('tunnel') as Group);
    const travel = 0.12;
    let minZ = Infinity;
    let maxZ = -Infinity;
    for (let index = 0; index <= 480; index++) {
      const current = pose(index * frame, seed);
      applyPose(playpen, current);
      playpen.updateMatrixWorld(true);
      expect(unit.containsBox(meshBounds(playpen))).toBe(true);
      const now = ballState(playpen);
      expect(now.box.min.y).toBeGreaterThanOrEqual(-1e-4);
      expect(now.box.min.y).toBeLessThan(0.005);
      expect(now.box.intersectsBox(tunnelBox)).toBe(false);
      minZ = Math.min(minZ, now.ball.position.z);
      maxZ = Math.max(maxZ, now.ball.position.z);
      expect(current).toEqual(pose(index * frame, seed));
      expect(pose(index * frame + cycle, seed).roll).toBeCloseTo(current.roll, 12);
      expect(pose(index * frame + cycle, seed).rotationX).toBeCloseTo(current.rotationX, 12);
      const next = pose((index + 1) * frame, seed);
      expect(Math.abs(next.roll - current.roll)).toBeLessThanOrEqual(travel * Math.PI * frame / cycle + 1e-10);
      expect(Math.abs(next.rotationX - current.rotationX)).toBeLessThanOrEqual((travel * Math.PI * frame / cycle) / rest.radius + 1e-10);
    }
    expect(maxZ - minZ).toBeGreaterThan(0.03);
    expect(maxZ - minZ).toBeLessThan(0.12);
    expect(minZ).toBeLessThan(restZ);
    expect(Math.abs(pose(cycle + frame / 2, seed).roll - pose(cycle - frame / 2, seed).roll)).toBeLessThanOrEqual(travel * Math.PI * frame / cycle + 1e-10);
    expect(Math.abs(pose(cycle + frame / 2, seed).rotationX - pose(cycle - frame / 2, seed).rotationX)).toBeLessThanOrEqual((travel * Math.PI * frame / cycle) / rest.radius + 1e-10);
  });

  it('rolls toward the tunnel mouth and matches rotation to distance so the ball does not slide', () => {
    expect(pose(0, 0)).toEqual(NEUTRAL);
    expect(pose(cycle / 2, 0).roll).toBeLessThan(0);
    expect(pose(0, 1)).not.toEqual(pose(0, 0));
    const playpen = createModel();
    applyPose(playpen, NEUTRAL);
    const rest = ballState(playpen);
    const restZ = rest.ball.position.z;
    const unit = new Box3(new Vector3(...PROP_UNIT_BOX.min), new Vector3(...PROP_UNIT_BOX.max));
    for (const seconds of [0, cycle / 4, cycle / 2, cycle]) {
      applyPose(playpen, pose(seconds, 0));
      playpen.updateMatrixWorld(true);
      expect(unit.containsBox(meshBounds(playpen))).toBe(true);
      expect(ballState(playpen).box.min.y).toBeCloseTo(0, 3);
      const now = ballState(playpen);
      const distance = now.ball.position.z - restZ;
      expect(now.ball.rotation.x).toBeCloseTo(distance / rest.radius, 5);
      expect(now.ball.rotation.y).toBeCloseTo(0, 8);
      expect(now.ball.rotation.z).toBeCloseTo(0, 8);
    }
    applyPose(playpen, pose(cycle / 2, 0));
    expect(ballState(playpen).ball.position.z).toBeLessThan(restZ);
  });

  it('applies absolute poses without drift and restores the neutral pose', () => {
    const playpen = createModel();
    const initial = meshBounds(playpen);
    const current = pose(1.25, 3);
    applyPose(playpen, current);
    const once = meshBounds(playpen);
    applyPose(playpen, current);
    expect(meshBounds(playpen)).toEqual(once);
    applyPose(playpen, NEUTRAL);
    expect(meshBounds(playpen)).toEqual(initial);
  });
});
