import { describe, expect, it } from 'vitest';
import { Box3, Color, Group, Mesh, MeshStandardMaterial, Raycaster, Texture, Vector3 } from 'three';
import { PROP_UNIT_BOX } from '../../stage/contracts';
import { palette } from '../palette';
import { createModel } from './model';

describe('Home Cage Prop', () => {
  it('builds independent Groups with body, roof and a front-facing arched door', () => {
    const house = createModel();
    expect(house).toBeInstanceOf(Group);
    expect(createModel()).not.toBe(house);
    for (const name of ['body', 'roof', 'door']) expect(house.getObjectByName(name)).toBeDefined();
    house.updateMatrixWorld(true);
    const door = house.getObjectByName('door')!;
    const bounds = new Box3().setFromObject(door);
    expect(bounds.min.z).toBeGreaterThan(0);
    const hit = (x: number, y: number) => new Raycaster(new Vector3(x, y, 1), new Vector3(0, 0, -1)).intersectObject(door, true).length > 0;
    expect(hit(0, 0.3)).toBe(true);
    expect(hit(0.14, 0.3)).toBe(false);
    expect(hit(0.14, 0.1)).toBe(true);
    const roof = house.getObjectByName('roof')!;
    const roofHeight = (x: number) => new Raycaster(new Vector3(x, 1, 0), new Vector3(0, -1, 0)).intersectObject(roof, true)[0].point.y;
    expect(roofHeight(0)).toBeGreaterThan(roofHeight(-0.3));
    expect(roofHeight(0)).toBeGreaterThan(roofHeight(0.3));
  });

  it('fits the unit box with fewer than 2,000 triangles and palette-only untextured geometry', () => {
    const house = createModel();
    const bounds = new Box3().setFromObject(house);
    expect(new Box3(new Vector3(...PROP_UNIT_BOX.min), new Vector3(...PROP_UNIT_BOX.max)).containsBox(bounds)).toBe(true);
    let triangles = 0;
    house.traverse((part) => {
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
