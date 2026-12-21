import { describe, expect, it } from 'vitest';
import { floorSize } from './floor';

describe('floorSize', () => {
  it('keeps depth at 2.5 for every Cage Floor box', () => {
    expect(floorSize(1280, 224).depth).toBe(2.5);
    expect(floorSize(375, 224).depth).toBe(2.5);
    expect(floorSize(800, 200).depth).toBe(2.5);
  });

  it('sets width to the CSS aspect ratio times 4 times 0.9', () => {
    expect(floorSize(1280, 224).width).toBeCloseTo((1280 / 224) * 4 * 0.9);
    expect(floorSize(375, 224).width).toBeCloseTo((375 / 224) * 4 * 0.9);
    expect(floorSize(448, 224).width).toBeCloseTo(2 * 4 * 0.9);
  });

  it('treats a square floor as aspect 1', () => {
    expect(floorSize(224, 224)).toEqual({ width: 4 * 0.9, depth: 2.5 });
  });

  it('returns a zero width when the Cage Floor has no CSS height', () => {
    expect(floorSize(1280, 0)).toEqual({ width: 0, depth: 2.5 });
    expect(floorSize(0, 0)).toEqual({ width: 0, depth: 2.5 });
  });
});
