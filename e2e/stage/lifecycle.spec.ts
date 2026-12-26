import { expect, test, type Page } from '@playwright/test';
import { collectConsoleErrors, gotoHome } from '../fixtures';

const CHUNK = /\/_astro\/StageCanvas[^/]*\.js/;

function onlyIn(projectName: string) {
  test.beforeEach(({}, testInfo) => {
    test.skip(testInfo.project.name !== projectName, `runs in the ${projectName} project`);
  });
}

function requestedChunks(page: Page): string[] {
  const urls: string[] = [];
  page.on('request', (request) => {
    if (CHUNK.test(request.url())) urls.push(request.url());
  });
  return urls;
}

const stageState = (page: Page) => page.locator('html').getAttribute('data-stage');

test.describe('the stage with WebGL', () => {
  onlyIn('desktop');

  test('mounts one canvas and reports ready', async ({ page }) => {
    const errors = collectConsoleErrors(page);
    const chunks = requestedChunks(page);
    await gotoHome(page);
    await expect(page.locator('html')).toHaveAttribute('data-stage', 'ready');
    await expect(page.locator('canvas')).toHaveCount(1);
    expect(chunks.length).toBeGreaterThan(0);
    expect(errors).toEqual([]);
  });

  test('keeps the canvas out of the way of the Visitor', async ({ page }) => {
    await gotoHome(page);
    const layer = page.locator('[data-stage-layer]');
    await expect(layer).toHaveAttribute('aria-hidden', 'true');
    await expect(layer).toHaveCSS('position', 'fixed');
    await expect(layer).toHaveCSS('pointer-events', 'none');
    await expect(page.locator('canvas')).toHaveCSS('pointer-events', 'none');
    const topElement = await page.evaluate(() => document.elementFromPoint(640, 400)?.tagName);
    expect(topElement).not.toBe('CANVAS');
  });

  test('losing the WebGL context turns the stage off without moving scroll or focus', async ({
    page,
  }) => {
    await gotoHome(page);
    await expect(page.locator('html')).toHaveAttribute('data-stage', 'ready');
    await page.evaluate(() => window.scrollTo(0, 300));
    await page.locator('[data-plain-toggle]').focus();
    const before = await page.evaluate(() => ({
      scrollY: window.scrollY,
      active: document.activeElement?.getAttribute('data-plain-toggle'),
    }));
    expect(before.active).not.toBeNull();

    await page.evaluate(() => {
      const gl = document.querySelector('canvas')?.getContext('webgl2');
      gl?.getExtension('WEBGL_lose_context')?.loseContext();
    });

    await expect(page.locator('html')).toHaveAttribute('data-stage', 'off');
    await expect(page.locator('canvas')).toHaveCount(0);
    const after = await page.evaluate(() => ({
      scrollY: window.scrollY,
      active: document.activeElement?.getAttribute('data-plain-toggle'),
    }));
    expect(after).toEqual(before);
  });

  test('a failed 3D chunk leaves the stage off with no canvas', async ({ page }) => {
    await page.route(CHUNK, (route) => route.abort());
    await gotoHome(page);
    await expect(page.locator('html')).toHaveAttribute('data-stage', 'off');
    await expect(page.locator('canvas')).toHaveCount(0);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  });

  test('Plain Mode removes the canvas and turning it off restores it', async ({ page }) => {
    await gotoHome(page);
    await expect(page.locator('html')).toHaveAttribute('data-stage', 'ready');
    const toggle = page.locator('[data-plain-toggle]');

    await toggle.click();
    await expect(page.locator('canvas')).toHaveCount(0);
    await expect(page.locator('html')).toHaveAttribute('data-stage', 'off');

    await toggle.click();
    await expect(page.locator('html')).toHaveAttribute('data-stage', 'ready');
    await expect(page.locator('canvas')).toHaveCount(1);
  });

  test('a Visitor who loads the page in Plain Mode gets no canvas and no 3D chunk until Plain Mode ends', async ({
    page,
  }) => {
    await page.addInitScript(() => {
      localStorage.setItem('habitat-plain', 'true');
    });
    const chunks = requestedChunks(page);
    await gotoHome(page);
    await expect(page.locator('canvas')).toHaveCount(0);
    expect(chunks).toEqual([]);

    await page.evaluate(() => delete document.documentElement.dataset.plain);
    await expect(page.locator('html')).toHaveAttribute('data-stage', 'ready');
    await expect(page.locator('canvas')).toHaveCount(1);
  });
});

test.describe('the stage without WebGL', () => {
  onlyIn('no-webgl');

  test('is off with no canvas, no 3D chunk, no console errors and collapsed slots', async ({
    page,
  }) => {
    const errors = collectConsoleErrors(page);
    const chunks = requestedChunks(page);
    await gotoHome(page);
    expect(await stageState(page)).toBe('off');
    await expect(page.locator('canvas')).toHaveCount(0);

    const heights = await page
      .locator('[data-prop-slot], [data-cage-floor]')
      .evaluateAll((slots) => slots.map((slot) => slot.getBoundingClientRect().height));
    expect(heights.length).toBeGreaterThan(0);
    expect(heights.every((height) => height === 0)).toBe(true);

    expect(chunks).toEqual([]);
    expect(errors).toEqual([]);
  });
});
