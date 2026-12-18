import { describe, it, expect } from 'vitest';
import { PATCH_PLACEMENTS } from '../../content/schemas';
import herdData from '../../data/herd.json';
import {
  BODY_RADII,
  HEAD_RADII,
  coatMaterials,
  mixHex,
  patchTransform,
  type Coat,
} from './coat';

const coat: Coat = {
  base: '#f6ead6',
  patches: [
    { color: '#c8742f', placement: 'rump' },
    { color: '#d98f4a', placement: 'forehead' },
  ],
  ear: '#e9b79a',
  eye: '#1a1210',
};

describe('coatMaterials', () => {
  it('colors the body, ears and eyes from the coat', () => {
    const materials = coatMaterials(coat);
    expect(materials.body.color).toBe('#f6ead6');
    expect(materials.ear.color).toBe('#e9b79a');
    expect(materials.eye.color).toBe('#1a1210');
  });

  it('gives one material per patch, in order, keeping its color and placement', () => {
    expect(coatMaterials(coat).patches).toEqual([
      { color: '#c8742f', placement: 'rump', roughness: expect.any(Number) },
      { color: '#d98f4a', placement: 'forehead', roughness: expect.any(Number) },
    ]);
  });

  it('has no patches for a plain coat', () => {
    expect(coatMaterials({ ...coat, patches: [] }).patches).toEqual([]);
  });

  it('makes fur matte and eyes glossy', () => {
    const materials = coatMaterials(coat);
    expect(materials.body.roughness).toBeGreaterThan(materials.eye.roughness);
  });

  it('is the same for the same coat and does not change the coat', () => {
    const before = JSON.stringify(coat);
    expect(coatMaterials(coat)).toEqual(coatMaterials(coat));
    expect(JSON.stringify(coat)).toBe(before);
  });

  it('tints the nose and feet from the coat, so they differ between Piggies', () => {
    const [first, second] = herdData.map((piggie) => coatMaterials(piggie.coat as Coat).skin.color);
    expect(first).toMatch(/^#[0-9a-f]{6}$/);
    expect(first).not.toBe(second);
  });
});

describe('mixHex', () => {
  it('returns either end at 0 and 1 and the midpoint at 0.5', () => {
    expect(mixHex('#000000', '#ffffff', 0)).toBe('#000000');
    expect(mixHex('#000000', '#ffffff', 1)).toBe('#ffffff');
    expect(mixHex('#000000', '#ffffff', 0.5)).toBe('#808080');
  });
});

describe('patchTransform', () => {
  it.each(PATCH_PLACEMENTS)('puts a %s patch on the surface of its part', (placement) => {
    const { part, position, radius } = patchTransform(placement);
    const radii = part === 'head' ? HEAD_RADII : BODY_RADII;
    // Normalised distance from the part's centre: just inside the surface, so a cap shows through.
    const distance = Math.hypot(...position.map((value, axis) => value / radii[axis]));
    expect(distance).toBeGreaterThan(0.8);
    expect(distance).toBeLessThan(1);
    expect(radius).toBeGreaterThan(0);
  });

  it('puts left patches on one side and right patches on the other', () => {
    expect(patchTransform('left-cheek').position[2]).toBeLessThan(0);
    expect(patchTransform('right-cheek').position[2]).toBeGreaterThan(0);
    expect(patchTransform('left-flank').position[2]).toBeLessThan(0);
    expect(patchTransform('right-flank').position[2]).toBeGreaterThan(0);
  });

  it('puts the back above and the rump behind the body centre', () => {
    expect(patchTransform('back').position[1]).toBeGreaterThan(0);
    expect(patchTransform('rump').position[0]).toBeLessThan(0);
  });

  it('attaches face patches to the head and coat patches to the body', () => {
    expect(patchTransform('forehead').part).toBe('head');
    expect(patchTransform('chin').part).toBe('head');
    expect(patchTransform('back').part).toBe('body');
  });
});
