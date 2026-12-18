import { describe, it, expect } from 'vitest';
import { cameraY, herdStage, unitsPerPixel } from './stage';

const PHONE = { width: 375, height: 667 };
const DESKTOP = { width: 1280, height: 800 };

describe('herdStage', () => {
  it('puts the two Piggies side by side, one left and one right of centre', () => {
    for (const viewport of [PHONE, DESKTOP]) {
      const { xs } = herdStage(viewport);
      expect(xs[0]).toBeLessThan(0);
      expect(xs[1]).toBeGreaterThan(0);
      expect(xs[0]).toBeCloseTo(-xs[1]);
    }
  });

  it('keeps both Piggies inside the screen at phone width', () => {
    const { scale, xs } = herdStage(PHONE);
    const halfWidth = (PHONE.width * unitsPerPixel(PHONE.height)) / 2;
    // Each Piggie is about 1.2 model units either side of its centre.
    expect(xs[1] + 1.2 * scale).toBeLessThan(halfWidth);
  });

  it('is smaller on a phone than on a desktop, and never larger than its cap', () => {
    expect(herdStage(PHONE).scale).toBeLessThan(herdStage(DESKTOP).scale);
    expect(herdStage({ width: 4000, height: 800 }).scale).toBe(herdStage(DESKTOP).scale);
  });

  it('stands them in the lower half of the first screen', () => {
    expect(herdStage(PHONE).y).toBeLessThan(0);
    expect(herdStage(DESKTOP).y).toBeLessThan(0);
  });
});

describe('cameraY', () => {
  it('is zero at the top of the page', () => {
    expect(cameraY(0, DESKTOP) + 0).toBe(0);
  });

  it('moves the camera down by exactly the scrolled distance, so the stage scrolls away with the page', () => {
    expect(cameraY(DESKTOP.height, DESKTOP)).toBeCloseTo(-unitsPerPixel(DESKTOP.height) * DESKTOP.height);
  });

  it('ignores overscroll above the top', () => {
    expect(cameraY(-80, DESKTOP) + 0).toBe(0);
  });
});
