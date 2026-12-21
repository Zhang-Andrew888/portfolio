import { describe, expect, it } from 'vitest';
import { Box3, Color, Group, Mesh, MeshStandardMaterial, Raycaster, Texture, Vector3 } from 'three';
import { PROP_UNIT_BOX } from '../../stage/contracts';
import { palette } from '../palette';
import { STRAND_COUNT, createModel } from './model';

describe('Hay Loft Cage Prop', () => {
  it('builds independent Groups with a rack, a ladder and numbered hay strands', () => {
    const prop = createModel();
    expect(prop).toBeInstanceOf(Group);
    expect(createModel()).not.toBe(prop);
    expect(prop.getObjectByName('rack')).toBeDefined();
    expect(prop.getObjectByName('ladder')).toBeDefined();
    expect(STRAND_COUNT).toBeGreaterThanOrEqual(5);
    for (let index = 0; index < STRAND_COUNT; index++) expect(prop.getObjectByName(`strand-${index}`)).toBeDefined();
    expect(prop.getObjectByName(`strand-${STRAND_COUNT}`)).toBeUndefined();
  });

  it('has a rack that faces +z and a ladder leaning on it', () => {
    const prop = createModel();
    prop.updateMatrixWorld(true);
    const rack = prop.getObjectByName('rack')!;
    const ladder = prop.getObjectByName('ladder')!;
    const front = new Raycaster(new Vector3(0, 0.3, 1), new Vector3(0, 0, -1)).intersectObject(rack, true);
    expect(front[0].point.z).toBeGreaterThan(0.1);
    const rackBounds = new Box3().setFromObject(rack);
    const ladderBounds = new Box3().setFromObject(ladder);
    expect(rackBounds.clone().expandByScalar(0.01).intersectsBox(ladderBounds)).toBe(true);
    expect(ladderBounds.max.y).toBeLessThan(rackBounds.max.y);
    expect(ladderBounds.min.y).toBeCloseTo(0, 2);
  });

  it('keeps every hay strand at least 0.02 units across and above the rack', () => {
    const prop = createModel();
    prop.updateMatrixWorld(true);
    const rackTop = new Box3().setFromObject(prop.getObjectByName('rack')!).max.y;
    for (let index = 0; index < STRAND_COUNT; index++) {
      const strand = prop.getObjectByName(`strand-${index}`)!;
      expect(new Box3().setFromObject(strand).max.y).toBeGreaterThan(rackTop);
      let meshes = 0;
      strand.traverse((part) => {
        if (!(part instanceof Mesh)) return;
        meshes++;
        part.geometry.computeBoundingBox();
        const size = part.geometry.boundingBox!.getSize(new Vector3());
        const [thin, thick] = [size.x, size.y, size.z].sort((a, b) => a - b);
        expect(thin).toBeGreaterThanOrEqual(0.02);
        expect(thick).toBeGreaterThanOrEqual(0.02);
      });
      expect(meshes).toBeGreaterThan(0);
    }
  });

  it('fits the unit box with fewer than 2,000 triangles and palette-only untextured geometry', () => {
    const prop = createModel();
    const bounds = new Box3().setFromObject(prop);
    expect(new Box3(new Vector3(...PROP_UNIT_BOX.min), new Vector3(...PROP_UNIT_BOX.max)).containsBox(bounds)).toBe(true);
    expect(bounds.min.y).toBeCloseTo(0, 2);
    let triangles = 0;
    prop.traverse((part) => {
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
