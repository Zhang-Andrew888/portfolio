import { expect, test } from '@playwright/test';
import { collectConsoleErrors, expectNoSideScroll } from '../fixtures';

test.describe('town page', () => {
  test('shows the name, the welcome and the buildings, without the site header', async ({ page }) => {
    await page.goto('/town');
    await expect(page.getByRole('heading', { level: 1, name: 'Andrew Zhang' })).toBeVisible();
    await expect(page.getByText('Welcome to my portfolio')).toBeVisible();
    await expect(page.getByText('Scroll to explore')).toBeVisible();
    await expect(page.getByRole('list', { name: 'Buildings' }).getByRole('listitem')).toHaveText([
      'Library',
      'Workstation',
      'Restaurant',
      'Post office',
    ]);
    await expect(page.getByRole('navigation')).toHaveCount(0);
  });

  test('ends with a thank you where there is no WebGL', async ({ page }, info) => {
    test.skip(info.project.name !== 'no-webgl', 'the journey test covers the 3D ending');
    await page.goto('/town');
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await expect(page.getByRole('heading', { level: 2, name: 'Thanks for spending some time in my little town' })).toBeInViewport({ ratio: 0.99 });
  });

  test('starts the scene where WebGL works, with no errors or sideways scroll', async ({ page }, info) => {
    const errors = collectConsoleErrors(page);
    await page.goto('/town');
    await page.waitForLoadState('networkidle');
    if (info.project.name === 'no-webgl') {
      await expect(page.locator('canvas')).toHaveCount(0);
    } else {
      await expect(page.locator('html')).toHaveAttribute('data-town', 'ready');
    }
    await expectNoSideScroll(page);
    expect(errors).toEqual([]);
  });
});
