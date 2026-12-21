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

// C2 uses spaces, unlike the older shared fixture's comma-separated format.
async function drawnBox(slot: Locator): Promise<Box | null> {
  const value = await slot.getAttribute('data-drawn-box');
  if (value === null) return null;
  const parts = value.split(' ').map(Number);
  expect(parts).toHaveLength(4);
  expect(parts.every(Number.isFinite)).toBe(true);
  const [x, y, width, height] = parts;
  return { x, y, width, height };
}

async function expectAlignedSlots(page: Page): Promise<void> {
  let visible = 0;
  for (const slot of await page.locator('[data-prop-slot]').all()) {
    const expected = await boxOf(slot);
    const viewport = page.viewportSize()!;
    if (expected.y + expected.height <= 0 || expected.y >= viewport.height) continue;
    visible++;
    await expect.poll(async () => {
      const drawn = await drawnBox(slot);
      const current = await boxOf(slot);
      return drawn ? Math.max(
        ...(['x', 'y', 'width', 'height'] as const).map((key) =>
          Math.abs(drawn[key] - current[key]),
        ),
      ) : Infinity;
    }).toBeLessThanOrEqual(1);
  }
  expect(visible).toBeGreaterThan(0);
  await expectNoSideScroll(page);
}

async function visitEverySlot(page: Page): Promise<void> {
  for (const slot of await page.locator('[data-prop-slot]').all()) {
    const sectionId = await slot.evaluate((element) => element.closest('section')!.id);
    await scrollToSection(page, sectionId);
    await slot.scrollIntoViewIfNeeded();
    await expectAlignedSlots(page);
  }
}

test.beforeEach(({}, testInfo) => {
  test.skip(testInfo.project.name === 'no-webgl', 'drawn Cage Props need WebGL');
});

test.describe('on-demand Cage Prop frames', () => {
  test.use({ reducedMotion: 'reduce' });

  test('requests no frames during two seconds of stillness', async ({ page }) => {
    const errors = collectConsoleErrors(page);
    await gotoHome(page);
    await expect(page.locator('html')).toHaveAttribute('data-stage', 'ready');
    await expectAlignedSlots(page);
    // Let mounting, font loading and resize observation finish before measuring stillness.
    await page.waitForTimeout(500);
    expect(await countFrames(page, 2000)).toBe(0);
    expect(errors).toEqual([]);
  });

  test('draws every visible Prop Slot in its box while scrolling', async ({ page }) => {
    const errors = collectConsoleErrors(page);
    await gotoHome(page);
    await expect(page.locator('html')).toHaveAttribute('data-stage', 'ready');
    await visitEverySlot(page);
    expect(errors).toEqual([]);
  });

  test('keeps drawn boxes aligned across 1280 to 375 to 1280 resizing', async ({ page }) => {
    const errors = collectConsoleErrors(page);
    await gotoHome(page);
    await expect(page.locator('html')).toHaveAttribute('data-stage', 'ready');
    for (const width of [1280, 375, 1280]) {
      const firstSlot = page.locator('[data-prop-slot]').first();
      const firstSection = await firstSlot.evaluate((element) => element.closest('section')!.id);
      // Keep a known Prop Slot on screen: the foundation's long content reflows on resize.
      await scrollToSection(page, firstSection);
      await page.setViewportSize({ width, height: 812 });
      await expectAlignedSlots(page);
      await visitEverySlot(page);
    }
    expect(errors).toEqual([]);
  });

  test('redraws after a visualViewport resize without a window resize', async ({ page }) => {
    await gotoHome(page);
    await expectAlignedSlots(page);
    await page.evaluate(() => {
      const slot = document.querySelector<HTMLElement>('[data-prop-slot]')!;
      // Emulate a layout offset from the phone URL bar, with only its resize notification.
      slot.style.transform = 'translateY(7px)';
      window.visualViewport!.dispatchEvent(new Event('resize'));
    });
    await expectAlignedSlots(page);
  });

  test('realigns after content reflow without scroll or resize and returns to stillness', async ({ page }) => {
    const errors = collectConsoleErrors(page);
    await gotoHome(page);
    await page.addStyleTag({ content: 'html { overflow-anchor: none; }' });
    await page.evaluate(() => document.fonts.ready);
    await expectAlignedSlots(page);
    await page.waitForTimeout(500);
    expect(await countFrames(page, 2000)).toBe(0);

    const slot = page.locator('[data-prop-slot]').first();
    const before = await boxOf(slot);
    const viewport = page.viewportSize();
    const scrollY = await page.evaluate(() => window.scrollY);
    await slot.evaluate((element) => {
      const heading = element.previousElementSibling as HTMLElement;
      heading.style.paddingBottom = '64px';
    });
    const after = await boxOf(slot);
    expect(Math.abs(after.y - before.y)).toBeGreaterThan(20);
    expect(after.width).toBe(before.width);
    expect(after.height).toBe(before.height);
    expect(await page.evaluate(() => window.scrollY)).toBe(scrollY);
    expect(page.viewportSize()).toEqual(viewport);
    await expectAlignedSlots(page);
    // A position-only change leaves every observed element's dimensions unchanged.
    await slot.evaluate((element) => { element.style.transform = 'translateY(30px)'; });
    await expectAlignedSlots(page);
    await slot.evaluate((element) => { element.style.height = '128px'; });
    await expectAlignedSlots(page);
    await page.waitForTimeout(500);
    expect(await countFrames(page, 2000)).toBe(0);
    expect(errors).toEqual([]);
  });
});

test('stops when all Prop Slots are off screen and resumes on return', async ({ page }) => {
  await gotoHome(page);
  await expectAlignedSlots(page);
  const firstSlot = page.locator('[data-prop-slot]').first();
  await expect(firstSlot).toHaveAttribute('data-prop-state', 'shown');
  expect(await countFrames(page, 1000)).toBeGreaterThan(0);
  const firstSection = await firstSlot.evaluate((element) => element.closest('section')!.id);
  const before = await firstSlot.getAttribute('data-drawn-box');
  await scrollToSection(page, 'about');
  await expect.poll(async () => {
    const boxes = await page.locator('[data-prop-slot]').evaluateAll((slots) =>
      slots.map((slot) => {
        const box = slot.getBoundingClientRect();
        return box.bottom <= 0 || box.top >= innerHeight;
      }),
    );
    return boxes.every(Boolean);
  }).toBe(true);
  await page.waitForTimeout(700);
  expect(await countFrames(page, 2000)).toBe(0);
  expect(await firstSlot.getAttribute('data-drawn-box')).toBe(before);
  await scrollToSection(page, firstSection);
  await firstSlot.scrollIntoViewIfNeeded();
  await expectAlignedSlots(page);
  expect(await countFrames(page, 1000)).toBeGreaterThan(0);
});

test('stops while document.hidden and redraws when visible again', async ({ page }) => {
  await gotoHome(page);
  await expectAlignedSlots(page);
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, value: true });
    document.dispatchEvent(new Event('visibilitychange'));
    window.dispatchEvent(new Event('resize'));
  });
  // A frame already queued before hiding may finish, but cannot restart the loop.
  await expect.poll(() => countFrames(page, 500)).toBe(0);
  expect(await countFrames(page, 2000)).toBe(0);
  await page.evaluate(() => {
    Reflect.deleteProperty(document, 'hidden');
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await expectAlignedSlots(page);
  expect(await countFrames(page, 1000)).toBeGreaterThan(0);
});
