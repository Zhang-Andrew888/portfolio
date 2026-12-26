import { expect, test } from '@playwright/test';
import { collectConsoleErrors, expectNoSideScroll } from '../fixtures';

for (const javaScriptEnabled of [true, false]) {
  test.describe(`Section navigation with scripts ${javaScriptEnabled ? 'on' : 'off'}`, () => {
    test.use({ javaScriptEnabled });

    test('sends each slim-nav link to its Section', async ({ page }) => {
      const errors = collectConsoleErrors(page);
      await page.goto('/');
      const nav = page.getByRole('navigation', { name: 'Sections', exact: true });
      await expect(nav.getByRole('link', { includeHidden: true })).toHaveText([
        'Home', 'Projects', 'Interests', 'Contact',
      ]);

      for (const [name, id] of [
        ['Home', 'home'],
        ['Projects', 'projects'],
        ['Interests', 'interests'],
        ['Contact', 'contact'],
      ] as const) {
        const menu = nav.getByRole('button', { name: 'Menu', exact: true });
        if (javaScriptEnabled && page.viewportSize()!.width < 768) {
          await menu.click();
        }
        const link = nav.getByRole('link', { name, exact: true });
        await expect(link).toHaveAttribute('href', `#${id}`);
        await link.click();
        await expect(page).toHaveURL(new RegExp(`#${id}$`));
        await expect(page.locator(`#${id}`)).toBeInViewport();
        await expectNoSideScroll(page);
      }
      expect(errors).toEqual([]);
    });
  });
}
