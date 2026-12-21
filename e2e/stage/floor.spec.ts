import { expect, test, type Locator, type Page } from '@playwright/test';
import {
  boxOf,
  collectConsoleErrors,
  countFrames,
  expectNoSideScroll,
  gotoHome,
  scrollToSection,
  type Box,
} from '../fixtures';

async function drawnBox(slot: Locator): Promise<Box | null> {
  const value = await slot.getAttribute('data-drawn-box');
  if (value === null) return null;
  const parts = value.split(' ').map(Number);
  expect(parts).toHaveLength(4);
  expect(parts.every(Number.isFinite)).toBe(true);
  const [x, y, width, height] = parts;
  return { x, y, width, height };
}

/** Collapse Prop Slots so only the Cage Floor can keep frames running. */
async function isolateFloorFromPropSlots(page: Page): Promise<void> {
  await page.addStyleTag({
    content:
      '[data-prop-slot] { block-size: 0 !important; min-block-size: 0 !important; margin: 0 !important; overflow: hidden !important; }',
  });
  await expect.poll(async () =>
    page.locator('[data-prop-slot]').evaluateAll((slots) =>
      slots.every((slot) => slot.getBoundingClientRect().height === 0),
    ),
  ).toBe(true);
}

async function floorOnScreen(page: Page): Promise<boolean> {
  return page.locator('[data-cage-floor]').evaluate((floor) => {
    const box = floor.getBoundingClientRect();
    return box.width > 0 && box.height > 0 && box.bottom > 0 && box.top < innerHeight;
  });
}

async function expectFloorAligned(page: Page): Promise<void> {
  const floor = page.locator('[data-cage-floor]');
  await floor.scrollIntoViewIfNeeded();
  await expect.poll(async () => {
    const drawn = await drawnBox(floor);
    const current = await boxOf(floor);
    return drawn
      ? Math.max(
          ...(['x', 'y', 'width', 'height'] as const).map((key) =>
            Math.abs(drawn[key] - current[key]),
          ),
        )
      : Infinity;
  }).toBeLessThanOrEqual(1);
  await expectNoSideScroll(page);
}

test.beforeEach(({}, testInfo) => {
  test.skip(testInfo.project.name === 'no-webgl', 'the Cage Floor view needs WebGL');
});

test.describe('the Cage Floor view', () => {
  test('sets lingering after scrolling to Wheek at Me and draws the floor in its box', async ({
    page,
  }) => {
    const errors = collectConsoleErrors(page);
    await gotoHome(page);
    await expect(page.locator('html')).toHaveAttribute('data-stage', 'ready');

    await scrollToSection(page, 'contact');
    await expect(page.locator('[data-cage-floor]')).toHaveAttribute('data-herd-state', 'lingering');
    await expectFloorAligned(page);
    expect(errors).toEqual([]);
  });

  test('keeps frames running while the lingering Herd is on screen and stops when the floor leaves', async ({
    page,
  }) => {
    const errors = collectConsoleErrors(page);
    await gotoHome(page);
    await expect(page.locator('html')).toHaveAttribute('data-stage', 'ready');
    await isolateFloorFromPropSlots(page);

    await scrollToSection(page, 'contact');
    const floor = page.locator('[data-cage-floor]');
    await floor.scrollIntoViewIfNeeded();
    await expect(floor).toHaveAttribute('data-herd-state', 'lingering');
    expect(await floorOnScreen(page)).toBe(true);
    await page.waitForTimeout(500);
    expect(await countFrames(page, 1000)).toBeGreaterThan(0);

    await scrollToSection(page, 'hutch');
    await expect.poll(() => floorOnScreen(page)).toBe(false);
    await page.waitForTimeout(700);
    expect(await countFrames(page, 2000)).toBe(0);

    await scrollToSection(page, 'contact');
    await floor.scrollIntoViewIfNeeded();
    await expect(floor).toHaveAttribute('data-herd-state', 'lingering');
    expect(await floorOnScreen(page)).toBe(true);
    expect(await countFrames(page, 1000)).toBeGreaterThan(0);
    expect(errors).toEqual([]);
  });
});

test.describe('the Cage Floor view with reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('sets still after scrolling to Wheek at Me and draws the floor in its box', async ({
    page,
  }) => {
    const errors = collectConsoleErrors(page);
    await gotoHome(page);
    await expect(page.locator('html')).toHaveAttribute('data-stage', 'ready');

    await scrollToSection(page, 'contact');
    await expect(page.locator('[data-cage-floor]')).toHaveAttribute('data-herd-state', 'still');
    await expectFloorAligned(page);
    expect(errors).toEqual([]);
  });

  test('requests no frames while the still Herd is on screen', async ({ page }) => {
    const errors = collectConsoleErrors(page);
    await gotoHome(page);
    await expect(page.locator('html')).toHaveAttribute('data-stage', 'ready');
    await isolateFloorFromPropSlots(page);

    await scrollToSection(page, 'contact');
    const floor = page.locator('[data-cage-floor]');
    await floor.scrollIntoViewIfNeeded();
    await expect(floor).toHaveAttribute('data-herd-state', 'still');
    expect(await floorOnScreen(page)).toBe(true);
    await page.waitForTimeout(500);
    expect(await countFrames(page, 2000)).toBe(0);
    expect(errors).toEqual([]);
  });
});
