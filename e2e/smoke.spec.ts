import { expect, test } from '@playwright/test';
import { collectConsoleErrors, expectNoSideScroll, gotoHome } from './fixtures';

test.describe('smoke', () => {
  test('the page loads with its Hutch heading', async ({ page }) => {
    await gotoHome(page);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  });

  test('the stage reports ready or off', async ({ page }) => {
    await gotoHome(page);
    await expect(page.locator('html')).toHaveAttribute('data-stage', /^(ready|off)$/);
  });

  test('the page has no sideways scroll', async ({ page }) => {
    await gotoHome(page);
    await expectNoSideScroll(page);
  });

  test('the page logs no console errors', async ({ page }) => {
    const errors = collectConsoleErrors(page);
    await gotoHome(page);
    expect(errors).toEqual([]);
  });
});
