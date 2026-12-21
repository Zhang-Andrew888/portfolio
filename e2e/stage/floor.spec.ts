import { expect, test, type Locator, type Page } from '@playwright/test';
import {
  boxOf,
  collectConsoleErrors,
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
});
