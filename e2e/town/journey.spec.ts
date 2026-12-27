import { expect, test } from '@playwright/test';
import { collectConsoleErrors } from '../fixtures';

test.describe('town journey', () => {
  test('scrolls from the sky down to the library and back', async ({ page }, info) => {
    test.skip(info.project.name === 'no-webgl', 'the journey needs WebGL');
    const errors = collectConsoleErrors(page);
    const html = page.locator('html');
    const heading = page.getByRole('heading', { level: 1, name: 'Andrew Zhang' });

    await page.goto('/town');
    await expect(html).toHaveAttribute('data-stage', 'sky');
    await expect(heading).toBeInViewport();

    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await expect(html).toHaveAttribute('data-stage', 'library', { timeout: 20_000 });
    await expect(heading).not.toBeInViewport();

    await page.evaluate(() => window.scrollTo(0, 0));
    await expect(html).toHaveAttribute('data-stage', 'sky', { timeout: 20_000 });
    await expect(heading).toBeInViewport();
    expect(errors).toEqual([]);
  });

  for (const reducedMotion of ['reduce', 'no-preference'] as const) {
    test(`the town ${reducedMotion === 'reduce' ? 'holds still' : 'moves'} with motion set to ${reducedMotion}`, async ({ page }, info) => {
      test.skip(info.project.name !== 'desktop', 'one viewport is enough');
      // Software rendering takes several seconds per screenshot.
      test.slow();
      await page.emulateMedia({ reducedMotion });
      await page.goto('/town');
      await expect(page.locator('html')).toHaveAttribute('data-town', 'ready');
      await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
      await expect(page.locator('html')).toHaveAttribute('data-stage', 'library', { timeout: 20_000 });

      const shot = async () => {
        await page.waitForTimeout(1500);
        return page.screenshot();
      };
      const first = await shot();
      expect(first.equals(await shot())).toBe(reducedMotion === 'reduce');
    });
  }
});
