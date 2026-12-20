import { describe, expect, it } from 'vitest';
import { Box3, Color, Group, Mesh, MeshStandardMaterial, Raycaster, Texture, Vector3 } from 'three';
import { PROP_UNIT_BOX } from '../../stage/contracts';
import { palette } from '../palette';
import { createModel } from './model';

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
