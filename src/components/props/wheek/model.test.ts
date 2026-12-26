import { describe, expect, it } from 'vitest';
import { Box3, Color, Group, Mesh, MeshStandardMaterial, Raycaster, Texture, Vector3 } from 'three';
import { PROP_UNIT_BOX } from '../../stage/contracts';
import { palette } from '../palette';
import { createModel } from './model';

describe('Wheek at Me Cage Prop', () => {
  it('builds independent Groups with a post, a mailbox and a flag, front facing +z', () => {
    const mailbox = createModel();
    expect(mailbox).toBeInstanceOf(Group);
    expect(createModel()).not.toBe(mailbox);
    for (const name of ['post', 'box', 'flag']) expect(mailbox.getObjectByName(name)).toBeDefined();
    mailbox.updateMatrixWorld(true);
    const post = mailbox.getObjectByName('post')!;
    const box = mailbox.getObjectByName('box')!;
    const flag = mailbox.getObjectByName('flag')!;
    const postBounds = new Box3().setFromObject(post);
    const boxBounds = new Box3().setFromObject(box);
    expect(postBounds.min.y).toBeGreaterThanOrEqual(-1e-6);
    expect(boxBounds.min.y).toBeGreaterThan(postBounds.min.y);
    expect(boxBounds.max.z).toBeGreaterThan(0);
    const doorHit = new Raycaster(new Vector3(0, (boxBounds.min.y + boxBounds.max.y) / 2, 1), new Vector3(0, 0, -1))
      .intersectObject(box, true);
    expect(doorHit.length).toBeGreaterThan(0);
    expect(doorHit[0].point.z).toBeGreaterThan(0);
    const flagColor = (flag instanceof Mesh ? flag.material : (flag as Group).children.find((child) => child instanceof Mesh) as Mesh)
      .material as MeshStandardMaterial;
    expect(flagColor.color.getHex()).toBe(new Color(palette.accent).getHex());
  });

  it('fits the unit box with fewer than 2,000 triangles and palette-only untextured geometry', () => {
    const mailbox = createModel();
    const bounds = new Box3().setFromObject(mailbox);
    expect(new Box3(new Vector3(...PROP_UNIT_BOX.min), new Vector3(...PROP_UNIT_BOX.max)).containsBox(bounds)).toBe(true);
    let triangles = 0;
    mailbox.traverse((part) => {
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
