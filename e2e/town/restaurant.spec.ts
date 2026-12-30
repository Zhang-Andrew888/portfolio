import { expect, test, type Page } from '@playwright/test';
import { collectConsoleErrors, expectNoSideScroll, findPointer, flyTo } from '../fixtures';

const enterButton = (page: Page) => page.getByRole('button', { name: 'Enter the restaurant' });
const leaveButton = (page: Page) => page.getByRole('button', { name: 'Leave' });
const card = (page: Page) => page.locator('.room-card');
const scrollY = (page: Page) => page.evaluate(() => Math.round(window.scrollY));

test.describe('restaurant', () => {
  // The software renderer draws both scenes slowly.
  test.slow();
  test.use({ contextOptions: { reducedMotion: 'reduce' } });

  test.beforeEach(async ({}, info) => {
    test.skip(info.project.name === 'no-webgl');
  });

  test('enter, open a dish from each course, and leave by button', async ({ page }) => {
    const errors = collectConsoleErrors(page);
    await flyTo(page, 'restaurant');
    const before = await scrollY(page);

    await enterButton(page).click();
    await expect(leaveButton(page)).toBeFocused();
    expect(new URL(page.url()).hash).toBe('#restaurant');

    // They live in the town, so they are not on the menu.
    await expect(page.getByRole('button', { name: /^(Cats|Guinea Pigs)$/ })).toHaveCount(0);

    for (const [dish, course, words] of [
      ['Cooking', 'From the Kitchen', 'French, Korean and Japanese food'],
      ['Hiking', 'Fresh Air', 'I love to explore nature'],
      ['Skiing', 'Fresh Air', 'PSIA Level 1'],
      ['Reading', 'Quiet Table', 'Pachinko'],
      ['Film', 'Quiet Table', 'I love watching anime'],
    ]) {
      await page.getByRole('button', { name: dish }).press('Enter');
      await expect(card(page).getByRole('heading', { name: dish })).toBeVisible();
      await expect(card(page)).toContainText(course);
      await expect(card(page)).toContainText(words);
      await expectNoSideScroll(page);
    }

    await page.getByRole('button', { name: 'Photography' }).press('Enter');
    await expect(card(page)).toContainText('Quiet Table');
    await expect(card(page).getByRole('link', { name: 'photogenicguineapig888 on Instagram' })).toHaveAttribute('href', 'https://www.instagram.com/photogenicguineapig888/');
    await expect(card(page)).toBeInViewport({ ratio: 1 });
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

  test('the mouse opens a dish', async ({ page }) => {
    await flyTo(page, 'restaurant');
    await enterButton(page).click();
    await expect(page.locator('html[data-restaurant="ready"]')).toBeAttached({ timeout: 40_000 });
    const { width, height } = page.viewportSize()!;
    // The croissants stand on the counter, right of the middle.
    const model = await findPointer(page, Array.from({ length: 8 }, (_, i) => [width / 2 + 90, height * (0.46 + i * 0.01)]));
    await page.mouse.click(...model);
    await expect(card(page).getByRole('heading', { name: 'Baking' })).toBeVisible();
  });

  test('Escape closes the card, then leaves', async ({ page }) => {
    await flyTo(page, 'restaurant');
    await enterButton(page).press('Enter');
    await page.getByRole('button', { name: 'Baking' }).press('Enter');
    await expect(card(page)).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(card(page)).toHaveCount(0);
    await expect(leaveButton(page)).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(leaveButton(page)).toHaveCount(0);
    await expect(enterButton(page)).toBeVisible();
  });

  test('the door leads in and Back leads out', async ({ page }) => {
    await flyTo(page, 'restaurant');
    const before = await scrollY(page);
    const { width, height } = page.viewportSize()!;
    // The door stands left of the middle of the last view.
    const door = await findPointer(page, Array.from({ length: 12 }, (_, i) => [width * (0.38 - i * 0.015), height * 0.58]));
    await page.mouse.click(...door);
    await expect(leaveButton(page)).toBeVisible();

    await page.goBack();
    await expect(leaveButton(page)).toHaveCount(0);
    await expect(enterButton(page)).toBeVisible();
    expect(await scrollY(page)).toBe(before);
    expect(new URL(page.url()).hash).toBe('');
  });
});

test('interests are read without WebGL', async ({ page }, info) => {
  test.skip(info.project.name !== 'no-webgl');
  await page.goto('/');
  const record = page.getByRole('region', { name: 'Restaurant: interests' });
  for (const name of ['From the Kitchen', 'Fresh Air', 'Quiet Table']) {
    await expect(record.getByRole('heading', { name })).toBeVisible();
  }
  await expect(record.getByRole('listitem')).toHaveCount(10);
  await expect(record).not.toContainText(/cats|guinea pigs/i);
  await expect(record).toContainText('French, Korean and Japanese food');
  await expect(record.getByRole('link', { name: 'photogenicguineapig888 on Instagram' })).toBeVisible();
  await expect(enterButton(page)).toHaveCount(0);
});
