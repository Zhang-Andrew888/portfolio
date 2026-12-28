import { expect, test, type Page } from '@playwright/test';
import about from '../../src/data/about.json' with { type: 'json' };
import courses from '../../src/data/courses.json' with { type: 'json' };
import { collectConsoleErrors, expectNoSideScroll, findPointer, flyTo } from '../fixtures';

const enterButton = (page: Page) => page.getByRole('button', { name: 'Enter the library' });
const leaveButton = (page: Page) => page.getByRole('button', { name: 'Leave' });
const scrollY = (page: Page) => page.evaluate(() => Math.round(window.scrollY));

test.describe('library', () => {
  // The software renderer draws both scenes slowly.
  test.slow();
  test.use({ contextOptions: { reducedMotion: 'reduce' } });

  test.beforeEach(async ({}, info) => {
    test.skip(info.project.name === 'no-webgl');
  });

  test('enter, read a book and the diploma, and leave by button', async ({ page }) => {
    const errors = collectConsoleErrors(page);
    await flyTo(page, 'library');
    const before = await scrollY(page);

    await enterButton(page).click();
    await expect(leaveButton(page)).toBeFocused();
    await page.getByRole('button', { name: /^CS 3110:/ }).focus();
    await expect(page.locator('.room-hint')).toHaveText('Functional Programming');
    await page.keyboard.press('Enter');
    await expect(page.locator('.room-card')).toContainText('CS 3110');
    for (const [number, name] of [['GERST 1126', 'Philosophies of Violence'], ['CLASS 2627', 'Odyssey in Ithaca']]) {
      await page.getByRole('button', { name: `${number}: ${name}` }).press('Enter');
      await expect(page.locator('.room-card')).toContainText(number);
      await expect(page.locator('.room-card')).toContainText(name);
    }
    await page.getByRole('button', { name: 'Diploma' }).focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('.room-card')).toContainText('Cornell University');
    await expect(page.locator('.room-card')).toContainText('Law & Society');
    await expectNoSideScroll(page);
    // The town waits where it was, however many things were focused.
    expect(await scrollY(page)).toBe(before);

    await leaveButton(page).click();
    await expect(enterButton(page)).toBeFocused();
    expect(await scrollY(page)).toBe(before);
    // The room's canvas is torn down a moment later, which must not take the town with it.
    await page.waitForTimeout(1000);
    await expect(page.locator('html[data-town="ready"]')).toBeAttached();
    await expect(enterButton(page)).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('About me opens from the portrait and the keyboard', async ({ page }) => {
    await flyTo(page, 'library');
    await enterButton(page).click();
    await expect(page.locator('html[data-library="ready"]')).toBeAttached({ timeout: 20_000 });
    const { width, height } = page.viewportSize()!;
    const card = page.locator('.room-card');
    const phone = width < height;

    // The portrait hangs in the middle of the back wall.
    await page.mouse.click(width * 0.5, height * (phone ? 0.16 : 0.13));
    await expect(card.getByRole('heading', { name: 'About me' })).toBeVisible();
    await expect(card).toContainText(about.subtitle);
    await expect(card).toContainText(about.paragraphs[0]);
    await expect(card).not.toContainText(about.paragraphs[1]);
    await page.keyboard.press('Escape');
    await expect(card).toHaveCount(0);

    await page.getByRole('button', { name: 'About me', exact: true }).press('Enter');
    await expect(card).toContainText(about.paragraphs[0]);
  });

  test('the mouse opens a book, and a drag only turns the view', async ({ page }) => {
    await flyTo(page, 'library');
    await enterButton(page).click();
    await expect(page.locator('html[data-library="ready"]')).toBeAttached({ timeout: 20_000 });
    const { width, height } = page.viewportSize()!;
    const card = page.locator('.room-card');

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
    await flyTo(page, 'library');
    await enterButton(page).press('Enter');
    await page.getByRole('button', { name: 'Diploma' }).press('Enter');
    await expect(page.locator('.room-card')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('.room-card')).toHaveCount(0);
    await expect(leaveButton(page)).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(leaveButton(page)).toHaveCount(0);
    await expect(enterButton(page)).toBeVisible();
  });

  test('the door leads in and Back leads out', async ({ page }) => {
    await flyTo(page, 'library');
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

test('About me, education and courses are read without WebGL', async ({ page }, info) => {
  test.skip(info.project.name !== 'no-webgl');
  await page.goto('/town');
  const record = page.getByRole('region', { name: 'Library: about me, education and courses' });
  await expect(record.getByRole('img', { name: about.photo.alt })).toBeVisible();
  await expect(record).toContainText(about.subtitle);
  await expect(record).toContainText(about.paragraphs[0]);
  await expect(record).toContainText('Cornell University');
  await expect(record.getByRole('listitem')).toHaveCount(courses.length);
  await expect(enterButton(page)).toHaveCount(0);
});
