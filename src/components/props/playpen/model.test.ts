import { describe, expect, it } from 'vitest';
import { Box3, Color, Group, Mesh, MeshStandardMaterial, Raycaster, Texture, Vector3 } from 'three';
import { PROP_UNIT_BOX } from '../../stage/contracts';
import { palette } from '../palette';
import { createModel } from './model';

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

describe('Playpen Cage Prop', () => {
  it('builds independent Groups with a tunnel lying on its side and a ball beside it', () => {
    const playpen = createModel();
    expect(playpen).toBeInstanceOf(Group);
    expect(createModel()).not.toBe(playpen);
    for (const name of ['tunnel', 'ball']) expect(playpen.getObjectByName(name)).toBeDefined();

    playpen.updateMatrixWorld(true);
    const tunnel = playpen.getObjectByName('tunnel')!;
    const ball = playpen.getObjectByName('ball')!;
    const tunnelBox = new Box3().setFromObject(tunnel);
    const ballBox = new Box3().setFromObject(ball);
    const tunnelSize = tunnelBox.getSize(new Vector3());
    const ballSize = ballBox.getSize(new Vector3());

    expect(tunnelBox.min.y).toBeGreaterThanOrEqual(-1e-6);
    expect(ballBox.min.y).toBeGreaterThanOrEqual(-1e-6);
    expect(tunnelSize.z).toBeGreaterThan(tunnelSize.y);
    expect(tunnelSize.x).toBeCloseTo(tunnelSize.y, 1);
    expect(ballSize.x).toBeCloseTo(ballSize.y, 1);
    expect(ballSize.z).toBeCloseTo(ballSize.y, 1);
    expect(tunnelBox.intersectsBox(ballBox)).toBe(false);

    const mouth = new Vector3(
      (tunnelBox.min.x + tunnelBox.max.x) / 2,
      (tunnelBox.min.y + tunnelBox.max.y) / 2,
      tunnelBox.max.z + 0.2,
    );
    const throughMouth = new Raycaster(mouth, new Vector3(0, 0, -1)).intersectObject(tunnel, true);
    expect(throughMouth.every((hit) => hit.point.z < tunnelBox.max.z - 0.02)).toBe(true);

    const ballCenter = ballBox.getCenter(new Vector3());
    const tunnelCenter = tunnelBox.getCenter(new Vector3());
    expect(ballCenter.distanceTo(tunnelCenter)).toBeLessThan(0.7);
    expect(meshBounds(ball as Group).min.y).toBeCloseTo(0, 3);
  });

  it('shows the tunnel lining when looking from inside toward the wall', () => {
    const playpen = createModel();
    playpen.updateMatrixWorld(true);
    const tunnel = playpen.getObjectByName('tunnel')!;
    const tunnelBox = new Box3().setFromObject(tunnel);
    const inside = tunnelBox.getCenter(new Vector3());
    const hits = new Raycaster(inside, new Vector3(1, 0, 0)).intersectObject(tunnel, true);
    expect(hits.length).toBeGreaterThan(0);
    expect(hits[0].distance).toBeGreaterThan(0.05);
    expect(hits[0].distance).toBeLessThan(0.16);
    expect(hits[0].point.x).toBeGreaterThan(inside.x);
  });

  it('shows weave strands on the ball surface instead of hiding them inside', () => {
    const playpen = createModel();
    playpen.updateMatrixWorld(true);
    const ball = playpen.getObjectByName('ball')!;
    const meshes: Mesh[] = [];
    ball.traverse((part) => {
      if (part instanceof Mesh) meshes.push(part);
    });
    const sphere = meshes.find((mesh) => mesh.geometry.type === 'SphereGeometry');
    const strands = meshes.filter((mesh) => mesh !== sphere);
    expect(sphere).toBeDefined();
    expect(strands.length).toBeGreaterThan(0);

    const center = ball.getWorldPosition(new Vector3());
    sphere!.geometry.computeBoundingSphere();
    const sphereRadius = sphere!.geometry.boundingSphere!.radius;
    let visible = 0;
    let onSurface = 0;
    for (const strand of strands) {
      const positions = strand.geometry.attributes.position;
      const step = Math.max(1, Math.floor(positions.count / 32));
      for (let index = 0; index < positions.count; index += step) {
        const vertex = new Vector3().fromBufferAttribute(positions, index).applyMatrix4(strand.matrixWorld);
        if (vertex.distanceTo(center) >= sphereRadius - 1e-4) onSurface += 1;
        const outward = vertex.clone().sub(center).normalize();
        const origin = vertex.clone().addScaledVector(outward, 0.2);
        const hits = new Raycaster(origin, outward.negate()).intersectObjects(meshes, false);
        if (hits[0]?.object === strand) visible += 1;
      }
    }
    expect(onSurface).toBeGreaterThan(0);
    expect(visible).toBeGreaterThan(0);
  });

  it('fits the unit box with fewer than 2,000 triangles and palette-only untextured geometry', () => {
    const playpen = createModel();
    const bounds = new Box3().setFromObject(playpen);
    expect(new Box3(new Vector3(...PROP_UNIT_BOX.min), new Vector3(...PROP_UNIT_BOX.max)).containsBox(bounds)).toBe(true);
    let triangles = 0;
    playpen.traverse((part) => {
      if (!(part instanceof Mesh)) return;
      triangles += (part.geometry.index?.count ?? part.geometry.attributes.position.count) / 3;
      expect(part.geometry.type).not.toMatch(/Text/);
      for (const material of Array.isArray(part.material) ? part.material : [part.material]) {
        expect(material).toBeInstanceOf(MeshStandardMaterial);
        expect(Object.values(material).some((value) => value instanceof Texture)).toBe(false);
        expect(Object.values(palette).map((color) => new Color(color).getHex())).toContain(material.color.getHex());
      }
    });
    expect(triangles).toBeGreaterThan(0);
    expect(triangles).toBeLessThan(2000);
  });
});
