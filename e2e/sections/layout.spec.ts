import { expect, test, type Page } from '@playwright/test';
import { boxOf, collectConsoleErrors, gotoHome, scrollToSection } from '../fixtures';

const sectionIds = ['home', 'projects', 'interests', 'contact'];

async function showPropSlots(page: Page) {
  await gotoHome(page);
  // Mock the C2 stage boundary independently of the island's implementation.
  await page.evaluate(() => { document.documentElement.dataset.stage = 'ready'; });
}

test('Prop Slots stay between headings and content on phones and beside content on desktop', async ({ page }) => {
  const errors = collectConsoleErrors(page);
  await showPropSlots(page);
  const desktop = page.viewportSize()!.width >= 1024;

  for (const id of sectionIds) {
    await scrollToSection(page, id);
    const section = page.locator(`section#${id}`);
    const slot = section.locator('[data-prop-slot]');
    const heading = await boxOf(section.getByRole('heading').first());
    const slotBox = await boxOf(slot);
    const content = section.locator(':scope > [data-prop-slot] ~ :not(script):not([data-cage-floor]):not(footer)');
    const firstContent = await boxOf(content.first());
    const sectionBox = await boxOf(section);
    expect(slotBox.y).toBeGreaterThanOrEqual(sectionBox.y);
    expect(slotBox.y + slotBox.height).toBeLessThanOrEqual(sectionBox.y + sectionBox.height);

    if (desktop) {
      expect(heading.x + heading.width).toBeLessThan(slotBox.x);
      expect(slotBox.width).toBe(320);
      expect(slotBox.height).toBe(320);
      expect(slotBox.x + slotBox.width).toBeCloseTo(sectionBox.x + sectionBox.width, 0);
      for (const element of await content.all()) {
        const contentBox = await boxOf(element);
        expect(contentBox.x + contentBox.width).toBeLessThan(slotBox.x);
      }
    } else {
      const label = section.locator('hgroup p');
      const headingEnd = await label.count() ? await boxOf(label) : heading;
      expect(slotBox.y).toBeGreaterThanOrEqual(headingEnd.y + headingEnd.height);
      expect(slotBox.y + slotBox.height).toBeLessThanOrEqual(firstContent.y);
      expect(slotBox.height).toBe(160);
      expect(slotBox.width).toBeLessThanOrEqual(256);
      expect(slotBox.x + slotBox.width / 2).toBeCloseTo(sectionBox.x + sectionBox.width / 2, 0);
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

test('desktop Prop Slots stay centered while scrolling and stop inside their Section', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await showPropSlots(page);
  for (const id of sectionIds) {
    const section = page.locator(`section#${id}`);
    const slot = section.locator('[data-prop-slot]');
    const clippingAncestors = await slot.evaluate((element) => {
      const clipping = [];
      for (let ancestor = element.parentElement; ancestor; ancestor = ancestor.parentElement) {
        const style = getComputedStyle(ancestor);
        if ([style.overflowX, style.overflowY].includes('hidden')) clipping.push(ancestor.tagName);
      }
      return clipping;
    });
    expect(clippingAncestors).toEqual([]);

    if (id !== 'contact') {
      await section.evaluate((element) => {
        window.scrollTo(0, window.scrollY + element.getBoundingClientRect().top + element.clientHeight / 2 - 400);
      });
      expect((await boxOf(slot)).y).toBeCloseTo(240, 0);
    }
    await section.evaluate((element) => {
      const bounds = element.getBoundingClientRect();
      window.scrollTo(0, window.scrollY + bounds.bottom - 160);
    });
    const sectionBox = await boxOf(section);
    const slotBox = await boxOf(slot);
    expect(slotBox.y).toBeGreaterThanOrEqual(sectionBox.y);
    expect(slotBox.y + slotBox.height).toBeLessThanOrEqual(sectionBox.y + sectionBox.height);
  }
});

test('Headline Projects stay larger in the desktop content column', async ({ page }) => {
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
