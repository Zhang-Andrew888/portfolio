import { expect, test } from '@playwright/test';
import { flyTo } from './fixtures';

test.describe('loading screen', () => {
  // The software renderer draws the town slowly.
  test.slow();

  test('counts up without going back, then uncovers a drawn town', async ({ page }, info) => {
    test.skip(info.project.name === 'no-webgl', 'there is no town to wait for');
    // Notes the number in the window on every frame, and what was true when the screen left.
    await page.addInitScript(() => {
      const log = { counts: [] as number[], progress: '', start: 0, end: 0 };
      Object.assign(window, { loaderLog: log });
      const look = () => {
        const count = document.querySelector('[data-part="count"]');
        if (count) {
          log.start ||= performance.now();
          const top = count.parentElement!.getBoundingClientRect().top - count.getBoundingClientRect().top;
          // Once it arrives, the window itself moves.
          if (!document.querySelector('[data-arrived]')) log.counts.push(Math.round((top / count.getBoundingClientRect().height) * 101));
        } else if (log.start) {
          log.end = performance.now();
          log.progress = document.documentElement.dataset.progress ?? '';
          return;
        }
        requestAnimationFrame(look);
      };
      requestAnimationFrame(look);
    });
    await page.goto('/');
    const loader = page.getByRole('progressbar', { name: 'Loading the town' });
    await expect(loader).toBeVisible();
    await page.mouse.wheel(0, 2000);
    await expect(loader).toHaveCount(0, { timeout: 20_000 });
    // The end is noted a frame later, which is slow to come in software.
    await page.waitForFunction(() => (window as unknown as { loaderLog: { end: number } }).loaderLog.end > 0);

    const log = await page.evaluate(() => (window as unknown as { loaderLog: { counts: number[]; progress: string; start: number; end: number } }).loaderLog);
    expect(log.counts[0]).toBeLessThan(5);
    expect(log.counts).toEqual([...log.counts].sort((a, b) => a - b));
    expect(log.counts.at(-1)).toBeGreaterThanOrEqual(90);
    expect(log.end - log.start).toBeGreaterThan(2000);
    expect(log.progress).toBe('drawn');
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
    await expect(page.locator('body > [inert]')).toHaveCount(0);
  });

  test('a reload starts back at the top', async ({ page }, info) => {
    test.skip(info.project.name === 'no-webgl', 'the plain page has no journey to restart');
    await flyTo(page, 'library');
    expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
    await page.reload();
    await expect(page.locator('html[data-stage="sky"]')).toBeAttached({ timeout: 20_000 });
    await expect(page.locator('#loader')).toHaveCount(0, { timeout: 20_000 });
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
  });

  test('keeps the guinea pig still when less motion is asked for', async ({ page }, info) => {
    test.skip(info.project.name === 'no-webgl', 'there is no town to wait for');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    await expect(page.locator('#loader')).toBeVisible();
    expect(await page.locator('[data-part="runner"]').evaluate((runner) => runner.getAnimations({ subtree: true }).length)).toBe(0);
    await expect(page.locator('#loader')).toHaveCount(0, { timeout: 20_000 });
  });

  test('gives way to the plain page when there is no 3D', async ({ page }, info) => {
    if (info.project.name !== 'no-webgl') await page.route(/TownScene.*\.js/, (route) => route.abort());
    await page.goto('/');
    await expect(page.locator('#loader')).toHaveCount(0);
    await expect(page.getByRole('heading', { name: 'Workstation: projects and skills' })).toBeVisible();
    await expect(page.locator('body > [inert]')).toHaveCount(0);
  });
});
