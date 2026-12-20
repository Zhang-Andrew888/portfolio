import { expect, test } from '@playwright/test';
import { collectConsoleErrors, expectNoSideScroll } from '../fixtures';

for (const javaScriptEnabled of [true, false]) {
  test.describe(`Home subsection navigation with scripts ${javaScriptEnabled ? 'on' : 'off'}`, () => {
    test.use({ javaScriptEnabled });

    test('preserves both Home subsection links until S4', async ({ page }) => {
      const errors = collectConsoleErrors(page);
      await page.goto('/');
      const nav = page.getByRole('navigation', { name: 'Sections', exact: true });
      await expect(nav.getByRole('link', { includeHidden: true })).toHaveText([
        'About', 'Projects', 'Education & Skills', 'Interests', 'Contact',
      ]);

      for (const [name, id] of [['About', 'about'], ['Education & Skills', 'education-skills']]) {
        const menu = nav.getByRole('button', { name: 'Menu', exact: true });
        if (javaScriptEnabled && page.viewportSize()!.width < 768) {
          await menu.click();
        }
        const link = nav.getByRole('link', { name, exact: true });
        await expect(link).toHaveAttribute('href', `#${id}`);
        await link.click();
        await expect(page).toHaveURL(new RegExp(`#${id}$`));
        await expect(page.locator(`#home #${id}`).getByRole('heading', { name, exact: true })).toBeInViewport();
        await expectNoSideScroll(page);
      }
      expect(errors).toEqual([]);
    });
  });
}
