import { expect, test } from '@playwright/test';
import { collectConsoleErrors, flyTo } from '../fixtures';

/** The software renderer takes seconds to load the town and to fly between stops. */
const JOURNEY_TIMEOUT = 150_000;

test.describe('town journey', () => {
  test('flies from the sky to each building and back', async ({ page }, info) => {
    test.skip(info.project.name === 'no-webgl', 'the journey needs WebGL');
    test.setTimeout(JOURNEY_TIMEOUT);
    const errors = collectConsoleErrors(page);
    const html = page.locator('html');
    const heading = page.getByRole('heading', { level: 1, name: 'Andrew Zhang' });

    await page.goto('/');
    await expect(html).toHaveAttribute('data-stage', 'sky', { timeout: 20_000 });
    await expect(heading).toBeInViewport();

    const enter = page.getByRole('button', { name: /^Enter the/ });
    await flyTo(page, 'library');
    await expect(heading).not.toBeInViewport();
    await expect(enter).toHaveText('Enter the library');
    await flyTo(page, 'to-train-station');
    await expect(enter).toHaveCount(0);
    await flyTo(page, 'train-station');
    await expect(enter).toHaveText('Enter the train station');
    await flyTo(page, 'to-workstation');
    await expect(enter).toHaveCount(0);
    await flyTo(page, 'workstation');
    await expect(enter).toHaveText('Enter the workstation');
    await flyTo(page, 'to-restaurant');
    await expect(enter).toHaveCount(0);
    await flyTo(page, 'restaurant');
    await expect(enter).toHaveText('Enter the restaurant');
    await flyTo(page, 'to-post-office');
    await expect(enter).toHaveCount(0);
    await flyTo(page, 'post-office');
    await expect(enter).toHaveText('Enter the post office');
    await flyTo(page, 'restaurant');
    await expect(enter).toHaveText('Enter the restaurant');
    await flyTo(page, 'workstation');
    await expect(enter).toHaveText('Enter the workstation');
    await flyTo(page, 'train-station');
    await expect(enter).toHaveText('Enter the train station');
    await flyTo(page, 'library');
    await expect(enter).toHaveText('Enter the library');

    await page.evaluate(() => window.scrollTo(0, 0));
    await expect(html).toHaveAttribute('data-stage', 'sky', { timeout: 20_000 });
    await expect(heading).toBeInViewport();
    expect(errors).toEqual([]);
  });

  for (const reducedMotion of ['reduce', 'no-preference'] as const) {
    test(`ends with a thank you with motion set to ${reducedMotion}`, async ({ page }, info) => {
      test.skip(info.project.name === 'no-webgl', 'the journey needs WebGL');
      test.setTimeout(JOURNEY_TIMEOUT);
      await page.emulateMedia({ reducedMotion });
      const enter = page.getByRole('button', { name: /^Enter the/ });

      await flyTo(page, 'post-office');
      await expect(enter).toHaveText('Enter the post office');
      await flyTo(page, 'thank-you');
      await expect(enter).toHaveCount(0);
      // The words are in the clouds, and here for screen readers.
      await expect(page.getByRole('heading', { level: 2, name: 'Thanks for spending some time in my little town' })).toBeAttached();
      await flyTo(page, 'post-office');
      await expect(enter).toHaveText('Enter the post office');
    });

    test(`the town ${reducedMotion === 'reduce' ? 'holds still' : 'moves'} with motion set to ${reducedMotion}`, async ({ page }, info) => {
      test.skip(info.project.name !== 'desktop', 'one viewport is enough');
      // Software rendering takes several seconds per screenshot.
      test.slow();
      await page.emulateMedia({ reducedMotion });
      await flyTo(page, 'library');

      const shot = async () => {
        await page.waitForTimeout(1500);
        return page.screenshot();
      };
      const first = await shot();
      expect(first.equals(await shot())).toBe(reducedMotion === 'reduce');
    });
  }
});
