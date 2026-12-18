import { describe, it, expect } from 'vitest';
import { cameraY, herdStage, pageRect, stageBox, unitsPerPixel, type Rect } from './stage';

const PHONE = { width: 375, height: 667 };
const DESKTOP = { width: 1280, height: 800 };

/**
 * The Hutch as laid out at each width: the header, then the h1, then the 192px Herd area, then the
 * margin before The Hay Loft's heading. All in page pixels.
 */
function hutchLayout(viewport: typeof PHONE, headerHeight: number, h1Height: number) {
  const gutter = viewport.width < 768 ? 16 : 48;
  const hutchTop = headerHeight;
  const areaTop = hutchTop + h1Height;
  const area: Rect = {
    left: gutter,
    right: viewport.width - gutter,
    top: areaTop,
    bottom: areaTop + 192,
  };
  const hutch: Rect = { ...area, top: hutchTop };
  return { hutch, area, h1Bottom: areaTop, nextContentTop: area.bottom + 32 };
}

const LAYOUTS = [
  ['375px', PHONE, hutchLayout(PHONE, 124, 43)],
  ['1280px', DESKTOP, hutchLayout(DESKTOP, 68, 58)],
] as const;

describe.each(LAYOUTS)('herdStage at %s', (_name, viewport, layout) => {
  const stage = herdStage(layout.area, viewport);
  const box = stageBox(stage, viewport);

  it('puts the two Piggies side by side, one left and one right of the area centre', () => {
    const centre = (layout.area.left + layout.area.right) / 2;
    const centreWorld = (centre - viewport.width / 2) * unitsPerPixel(viewport.height);
    expect(stage.xs[0]).toBeLessThan(centreWorld);
    expect(stage.xs[1]).toBeGreaterThan(centreWorld);
    expect(stage.xs[0] + stage.xs[1]).toBeCloseTo(2 * centreWorld);
  });

  it('stays inside the Hutch', () => {
    expect(box.left).toBeGreaterThanOrEqual(layout.hutch.left);
    expect(box.right).toBeLessThanOrEqual(layout.hutch.right);
    expect(box.top).toBeGreaterThanOrEqual(layout.hutch.top);
    expect(box.bottom).toBeLessThanOrEqual(layout.hutch.bottom);
  });

  it('stays clear of the heading above and the content that follows', () => {
    expect(box.top).toBeGreaterThanOrEqual(layout.h1Bottom);
    expect(box.bottom).toBeLessThan(layout.nextContentTop);
  });

  it('is big enough to see', () => {
    expect(box.right - box.left).toBeGreaterThan(viewport.width / 4);
    expect(box.bottom - box.top).toBeGreaterThan(60);
  });
});

describe('herdStage sizing', () => {
  it('is smaller on a phone than on a desktop, and never larger than its cap', () => {
    const [, phone, phoneLayout] = LAYOUTS[0];
    const [, desktop, desktopLayout] = LAYOUTS[1];
    expect(herdStage(phoneLayout.area, phone).scale).toBeLessThan(
      herdStage(desktopLayout.area, desktop).scale,
    );
    const huge: Rect = { left: 0, right: 4000, top: 0, bottom: 2000 };
    expect(herdStage(huge, DESKTOP).scale).toBe(herdStage(desktopLayout.area, desktop).scale);
  });

  it('shrinks to fit a short area, so the Piggies never reach past it', () => {
    const short: Rect = { left: 48, right: 1232, top: 200, bottom: 260 };
    const box = stageBox(herdStage(short, DESKTOP), DESKTOP);
    expect(box.top).toBeGreaterThanOrEqual(short.top);
    expect(box.bottom).toBeLessThanOrEqual(short.bottom);
  });

  it('draws nothing visible for an empty area', () => {
    const empty: Rect = { left: 100, right: 100, top: 100, bottom: 100 };
    expect(herdStage(empty, DESKTOP).scale).toBe(0);
  });

  it('keeps the Piggies in the page when it is scrolled before measuring', () => {
    const scrolled = pageRect({ left: 48, right: 1232, top: -300, bottom: -108 }, { x: 0, y: 500 });
    expect(scrolled).toEqual({ left: 48, right: 1232, top: 200, bottom: 392 });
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
