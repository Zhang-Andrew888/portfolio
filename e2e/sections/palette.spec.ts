import { expect, test, type Page } from '@playwright/test';
import { collectConsoleErrors, gotoHome } from '../fixtures';

async function bodyColors(page: Page) {
  return page.evaluate(() => {
    const style = getComputedStyle(document.body);
    return { background: style.backgroundColor, color: style.color };
  });
}

test('keeps the Day palette when the system color scheme is dark', async ({ page, browser }) => {
  const errors = collectConsoleErrors(page);

  const lightContext = await browser.newContext({ colorScheme: 'light' });
  const lightPage = await lightContext.newPage();
  await gotoHome(lightPage);
  const light = await bodyColors(lightPage);
  await lightContext.close();

  await page.emulateMedia({ colorScheme: 'dark' });
  await gotoHome(page);
  const dark = await bodyColors(page);

  expect(dark.background).toBe(light.background);
  expect(dark.color).toBe(light.color);
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).colorScheme)).toBe(
    'light',
  );
  expect(errors).toEqual([]);
});
