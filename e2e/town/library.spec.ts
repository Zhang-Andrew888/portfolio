import { expect, test, type Page } from '@playwright/test';
import { collectConsoleErrors, expectNoSideScroll } from '../fixtures';

async function walkToLibrary(page: Page) {
  await page.goto('/town');
  await expect(page.locator('html[data-town="ready"]')).toBeAttached({ timeout: 20_000 });
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await expect(page.locator('html[data-stage="library"]')).toBeAttached();
}

const enterButton = (page: Page) => page.getByRole('button', { name: 'Enter the library' });
const leaveButton = (page: Page) => page.getByRole('button', { name: 'Leave' });
const scrollY = (page: Page) => page.evaluate(() => Math.round(window.scrollY));

/** The first of these points where the mouse turns into a pointer. */
async function findPointer(page: Page, points: number[][]): Promise<[number, number]> {
  for (const [x, y] of points) {
    await page.mouse.move(x, y);
    await page.waitForTimeout(250);
    if ((await page.evaluate(() => document.body.style.cursor)) === 'pointer') return [x, y];
  }
  throw new Error('Nothing to click was found');
}

test.describe('library', () => {
  // The software renderer draws both scenes slowly.
  test.slow();
  test.use({ contextOptions: { reducedMotion: 'reduce' } });

  test.beforeEach(async ({}, info) => {
    test.skip(info.project.name === 'no-webgl');
  });

  test('enter, read a book and the diploma, and leave by button', async ({ page }) => {
    const errors = collectConsoleErrors(page);
    await walkToLibrary(page);
    const before = await scrollY(page);

    await enterButton(page).click();
    await expect(leaveButton(page)).toBeFocused();
    await page.getByRole('button', { name: /^CS 3110:/ }).focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('.library-card')).toContainText('CS 3110');
    await page.getByRole('button', { name: 'Diploma' }).focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('.library-card')).toContainText('Cornell University');
    await expect(page.locator('.library-card')).toContainText('Law & Society');
    await expectNoSideScroll(page);

    await leaveButton(page).click();
    await expect(enterButton(page)).toBeFocused();
    expect(await scrollY(page)).toBe(before);
    // The room's canvas is torn down a moment later, which must not take the town with it.
    await page.waitForTimeout(1000);
    await expect(page.locator('html[data-town="ready"]')).toBeAttached();
    await expect(enterButton(page)).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('the mouse opens a book, and a drag only turns the view', async ({ page }) => {
    await walkToLibrary(page);
    await enterButton(page).click();
    await expect(page.locator('html[data-library="ready"]')).toBeAttached({ timeout: 20_000 });
    const { width, height } = page.viewportSize()!;
    const card = page.locator('.library-card');

    const book = await findPointer(page, Array.from({ length: 30 }, (_, i) => [width * (0.1 + i * 0.027), height * 0.43]));
    await page.mouse.click(...book);
    await expect(card).toBeVisible();
    await page.keyboard.press('Escape');

    await page.mouse.move(0, 0);
    const before = await page.screenshot();
    await page.mouse.move(...book);
    await page.mouse.down();
    await page.mouse.move(book[0] + width * 0.4, book[1], { steps: 5 });
    await page.mouse.up();
    await page.mouse.move(0, 0);
    await expect.poll(async () => before.equals(await page.screenshot())).toBe(false);
    await expect(card).toHaveCount(0);
  });

  test('Escape closes the card, then leaves', async ({ page }) => {
    await walkToLibrary(page);
    await enterButton(page).press('Enter');
    await page.getByRole('button', { name: 'Diploma' }).press('Enter');
    await expect(page.locator('.library-card')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('.library-card')).toHaveCount(0);
    await expect(leaveButton(page)).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(leaveButton(page)).toHaveCount(0);
    await expect(enterButton(page)).toBeVisible();
  });

  test('the door leads in and Back leads out', async ({ page }) => {
    await walkToLibrary(page);
    const before = await scrollY(page);
    const { width, height } = page.viewportSize()!;
    const leave = leaveButton(page);
    // The door sits below the middle of the last view.
    const door = await findPointer(page, Array.from({ length: 12 }, (_, i) => [width / 2, height * (0.45 + i * 0.03)]));
    await page.mouse.click(...door);
    await expect(leave).toBeVisible();

    await page.goBack();
    await expect(leave).toHaveCount(0);
    await expect(enterButton(page)).toBeVisible();
    expect(await scrollY(page)).toBe(before);
    expect(new URL(page.url()).hash).toBe('');
  });
});

test('education and courses are read without WebGL', async ({ page }, info) => {
  test.skip(info.project.name !== 'no-webgl');
  await page.goto('/town');
  const record = page.getByRole('region', { name: 'Library: education and courses' });
  await expect(record).toContainText('Cornell University');
  await expect(record.getByRole('listitem')).toHaveCount(13);
  await expect(enterButton(page)).toHaveCount(0);
});
