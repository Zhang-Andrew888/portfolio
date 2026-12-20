import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  MIN_PIGGIE_DIAMETER,
  assignPiggieTarget,
  piggieForPlace,
  projectedPiggieBounds,
  reservedColumn,
  settleSpot,
  type PiggieTarget,
} from './settleSpot';
import type { Rect, Viewport } from './stage';

// Keep all six original Place cases independent of the current Section list.
const PLACES = ['hutch', 'about', 'projects', 'education-skills', 'interests', 'contact']
  .map((id) => ({ id }));

/** The room a Place leaves the Herd at its inline end on desktop, read from the design token. */
const HERD_GUTTER_PX = (() => {
  const css = readFileSync(join(__dirname, '../../styles/tokens.css'), 'utf8');
  const match = css.match(/@media \(min-width: 64rem\)\s*{\s*:root\s*{\s*--herd-gutter:\s*([\d.]+)rem/);
  expect(match, 'a desktop --herd-gutter token').not.toBeNull();
  return Number.parseFloat(match![1]) * 16;
})();

/** A Place as the page lays it out: main's side padding, then the Place's own padding for the Herd. */
function layoutPlace(index: number, viewport: Viewport) {
  const wide = viewport.width >= 1024;
  const side = viewport.width < 768 ? 16 : 48;
  const section = { left: side, right: viewport.width - side, top: 80 + index * 10, bottom: 760 };
  const padding = { left: 0, right: wide ? HERD_GUTTER_PX : 0 };
  // Children fill the content box; a wide one that spills over takes more of the gutter.
  const children = [{ ...section, right: section.right - padding.right }];
  return { section, content: reservedColumn(section, padding, children) };
}

function intersects(a: Rect, b: Rect): boolean {
  return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
}

describe('Herd settling spots', () => {
  it('keeps the Piggie outside the reserved content column for every Place at phone and desktop widths', () => {
    for (const viewport of [
      { width: 375, height: 812 },
      { width: 1280, height: 800 },
      { width: 1280, height: 1600 },
    ]) {
      for (const [index, place] of PLACES.entries()) {
        const { section, content } = layoutPlace(index, viewport);
        const spot = settleSpot(section, viewport, content);
        expect(intersects(spot, content), `${place.id} at ${viewport.width}px`).toBe(false);
        expect(spot.right).toBeLessThanOrEqual(viewport.width);
        if (!spot.visible) {
          expect(spot.left).toBe(spot.right);
          continue;
        }
        for (const rotationY of [-0.55, Math.PI + 0.55]) {
          const model = projectedPiggieBounds(
            { x: (spot.left + spot.right) / 2, y: (spot.top + spot.bottom) / 2 },
            spot.scale,
            viewport,
            rotationY,
          );
          expect(model.left).toBeGreaterThanOrEqual(spot.left - 0.001);
          expect(model.right).toBeLessThanOrEqual(spot.right + 0.001);
          expect(intersects(model, content)).toBe(false);
        }
      }
    }
  });

  it('draws a Piggie of a usable size beside every Place on desktop, never a speck', () => {
    for (const viewport of [
      { width: 1280, height: 800 },
      { width: 1280, height: 1600 },
      { width: 1024, height: 768 },
    ]) {
      for (const [index, place] of PLACES.entries()) {
        const { section, content } = layoutPlace(index, viewport);
        const spot = settleSpot(section, viewport, content);
        expect(spot.visible, `${place.id} at ${viewport.width}px`).toBe(true);
        expect(spot.right - spot.left, `${place.id} at ${viewport.width}px`).toBeGreaterThanOrEqual(MIN_PIGGIE_DIAMETER.desktop);
      }
    }
  });

  it('keeps the Piggie out of view where a Place leaves no room, rather than drawing a speck', () => {
    // A tablet: wide enough for desktop sizes, with only the page's 48px side margin free.
    const viewport = { width: 900, height: 1000 };
    const { section, content } = layoutPlace(1, viewport);
    expect(content.right).toBe(852);
    expect(settleSpot(section, viewport, content).visible).toBe(false);
  });

  it('measures the reserved column from the Section less its padding, widened by anything that spills over', () => {
    const section = { left: 48, right: 1232, top: 100, bottom: 900 };
    expect(reservedColumn(section, { left: 0, right: 208 }, [])).toEqual({ left: 48, right: 1024, top: 100, bottom: 900 });
    const spill = { left: 48, right: 1100, top: 120, bottom: 880 };
    expect(reservedColumn(section, { left: 0, right: 208 }, [spill]).right).toBe(1100);
  });

  it('alternates Piggies across Places', () => {
    expect(PLACES.map((_, index) => piggieForPlace(index))).toEqual([0, 1, 0, 1, 0, 1]);
  });

  it('restores the assigned Piggie to The Hutch after a Place hid it', () => {
    const hutch: PiggieTarget = { x: 2, y: 3, scale: 0.4, visible: true };
    const away: PiggieTarget = { x: 0, y: 0, scale: 0, visible: false };
    const other: PiggieTarget = { x: 5, y: 6, scale: 0.3, visible: true };
    const atPlace = assignPiggieTarget([hutch, other], 0, away);
    expect(atPlace[0].visible).toBe(false);

    const returned = assignPiggieTarget(atPlace, piggieForPlace(0), hutch);
    expect(returned[0]).toEqual(hutch);
    expect(returned[1]).toEqual(other);
  });
});
