import { expect, test, type Page } from '@playwright/test';
import { boxOf, collectConsoleErrors, gotoHome, scrollToSection } from '../fixtures';

const sectionIds = ['home', 'projects', 'interests', 'contact'];

async function showPropSlots(page: Page) {
  await gotoHome(page);
  // Mock the stage boundary independently of the island's implementation.
  await page.evaluate(() => { document.documentElement.dataset.stage = 'ready'; });
}

test('the Home Prop Slot stands in the gorge, below the introduction card', async ({ page }) => {
  const errors = collectConsoleErrors(page);
  await showPropSlots(page);
  const desktop = page.viewportSize()!.width >= 1024;
  const scene = await boxOf(page.locator('section#home .gorge-scene'));
  const card = await boxOf(page.locator('section#home .intro-card'));
  const slot = await boxOf(page.locator('section#home [data-prop-slot]'));

  expect(slot.height).toBe(desktop ? 256 : 160);
  expect(slot.width).toBeLessThanOrEqual(256);
  expect(slot.y).toBeGreaterThanOrEqual(card.y + card.height);
  expect(slot.y + slot.height).toBeLessThanOrEqual(scene.y + scene.height);
  expect(errors).toEqual([]);
});

test('scene Prop Slots sit under the heading on phones and beside it on desktop', async ({ page }) => {
  const errors = collectConsoleErrors(page);
  await showPropSlots(page);
  const desktop = page.viewportSize()!.width >= 1024;

  for (const id of sectionIds.filter((sectionId) => sectionId !== 'home')) {
    await scrollToSection(page, id);
    const section = page.locator(`section#${id}`);
    const headings = await boxOf(section.locator('hgroup'));
    const slot = await boxOf(section.locator('[data-prop-slot]'));
    const content = section.locator(
      ':scope > .scene-head ~ :not(script):not([data-cage-floor]):not(footer):not(.habitat-decor)',
    );
    const firstContent = await boxOf(content.first());
    const sectionBox = await boxOf(section);
    expect(slot.y).toBeGreaterThanOrEqual(sectionBox.y);
    expect(slot.y + slot.height).toBeLessThanOrEqual(firstContent.y);

    if (desktop) {
      expect(slot.width).toBe(256);
      expect(slot.height).toBe(256);
      expect(headings.x + headings.width).toBeLessThan(slot.x);
      // The heading and the Prop are centered as one row.
      expect((headings.x + slot.x + slot.width) / 2).toBeCloseTo(sectionBox.x + sectionBox.width / 2, 0);
    } else {
      expect(slot.height).toBe(160);
      expect(slot.width).toBeLessThanOrEqual(256);
      expect(slot.y).toBeGreaterThanOrEqual(headings.y + headings.height);
      expect(slot.x + slot.width / 2).toBeCloseTo(sectionBox.x + sectionBox.width / 2, 0);
    }
  }
  expect(errors).toEqual([]);
});

test('Sections never scroll sideways and the Cage Floor spans their full width', async ({ page }) => {
  await showPropSlots(page);
  for (const width of [320, 375, 768, 1024, 1280, 1920]) {
    await page.setViewportSize({ width, height: 812 });
    await scrollToSection(page, 'contact');
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    const section = await boxOf(page.locator('section#contact'));
    const floor = await boxOf(page.locator('[data-cage-floor]'));
    expect(floor.x).toBe(section.x);
    expect(floor.width).toBe(section.width);
    expect(floor.height).toBe(224);
  }
});

test('Headline Projects stay larger on desktop', async ({ page }) => {
  await showPropSlots(page);
  for (const width of [1024, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    const headlineWidths = await page.locator('[data-project][data-headline="true"]')
      .evaluateAll((elements) => elements.map((element) => element.getBoundingClientRect().width));
    const otherWidths = await page.locator('[data-project][data-headline="false"]')
      .evaluateAll((elements) => elements.map((element) => element.getBoundingClientRect().width));
    expect(headlineWidths).toHaveLength(3);
    expect(otherWidths).toHaveLength(4);
    expect(Math.min(...headlineWidths)).toBeGreaterThan(Math.max(...otherWidths));
  }
});

test('Plain Mode collapses all Prop Slots and the Cage Floor without changing content and survives reload', async ({ page }) => {
  await showPropSlots(page);
  const content = await page.locator('main').innerText();
  const decor = page.locator('[data-prop-slot], [data-cage-floor]');
  expect(await decor.evaluateAll((elements) => elements.every((element) => element.getBoundingClientRect().height > 0))).toBe(true);
  await page.getByRole('button', { name: 'Skip the hay' }).click();

  for (const reload of [false, true]) {
    if (reload) {
      await page.reload();
      await page.waitForFunction(() => ['ready', 'off'].includes(document.documentElement.dataset.stage ?? ''));
      // Keep the stage available so Plain Mode alone must collapse the decoration.
      await page.evaluate(() => { document.documentElement.dataset.stage = 'ready'; });
    }
    await expect(page.getByRole('button', { name: 'Skip the hay' })).toHaveAttribute('aria-pressed', 'true');
    expect(await decor.evaluateAll((elements) => elements.map((element) => element.getBoundingClientRect().height))).toEqual([0, 0, 0, 0, 0]);
    expect(await page.locator('main').innerText()).toBe(content);
  }
});

test('the Cage Floor stays below the last contact link at 375x812', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await showPropSlots(page);
  await scrollToSection(page, 'contact');
  const lastLink = await boxOf(page.locator('section#contact ul').getByRole('link').last());
  const floor = await boxOf(page.locator('[data-cage-floor]'));
  expect(floor.y).toBeGreaterThan(lastLink.y + lastLink.height);
});
