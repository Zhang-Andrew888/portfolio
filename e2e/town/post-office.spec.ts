import { expect, test, type Page } from '@playwright/test';
import { collectConsoleErrors, expectNoSideScroll, findPointer, flyTo } from '../fixtures';

const EMAIL = 'azhappy888@gmail.com';
const enterButton = (page: Page) => page.getByRole('button', { name: 'Enter the post office' });
const leaveButton = (page: Page) => page.getByRole('button', { name: 'Leave' });
const card = (page: Page) => page.locator('.room-card');
const scrollY = (page: Page) => page.evaluate(() => Math.round(window.scrollY));

test.describe('post office', () => {
  // The software renderer draws both scenes slowly.
  test.slow();
  test.use({ contextOptions: { reducedMotion: 'reduce' } });

  test.beforeEach(async ({}, info) => {
    test.skip(info.project.name === 'no-webgl');
  });

  test('enter, open each piece of mail, and leave by button', async ({ page }) => {
    const errors = collectConsoleErrors(page);
    await flyTo(page, 'post-office');
    const before = await scrollY(page);

    await enterButton(page).click();
    await expect(leaveButton(page)).toBeFocused();
    expect(new URL(page.url()).hash).toBe('#post-office');

    for (const [label, action, href] of [
      ['GitHub', 'See my code', /^https:\/\/github\.com\//],
      ['LinkedIn', 'Connect', /^https:\/\/www\.linkedin\.com\/in\//],
    ] as const) {
      await page.getByRole('button', { name: `${label}: ${action}` }).press('Enter');
      await expect(card(page).getByRole('heading', { name: label })).toBeVisible();
      const link = card(page).getByRole('link', { name: `Open ${label}` });
      await expect(link).toHaveAttribute('href', href);
      await expect(link).toHaveAttribute('target', '_blank');
      await expectNoSideScroll(page);
    }

    await page.getByRole('button', { name: 'Email: Send a letter' }).press('Enter');
    await expect(card(page)).toContainText(EMAIL);
    await expect(card(page).getByRole('link', { name: 'Write an email' })).toHaveAttribute('href', `mailto:${EMAIL}`);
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

  for (const allowed of [true, false]) {
    test(`the address ${allowed ? 'is copied' : 'is selected when copying is blocked'}`, async ({ page }) => {
      await page.addInitScript((works) => {
        const writeText = async (text: string) => {
          if (!works) throw new DOMException('blocked', 'NotAllowedError');
          document.documentElement.dataset.copied = text;
        };
        Object.defineProperty(navigator, 'clipboard', { value: { writeText } });
      }, allowed);
      await flyTo(page, 'post-office');
      await enterButton(page).press('Enter');
      await page.getByRole('button', { name: 'Email: Send a letter' }).press('Enter');
      await card(page).getByRole('button', { name: 'Copy address' }).press('Enter');
      if (allowed) {
        await expect(card(page).getByRole('button', { name: 'Copied' })).toBeVisible();
        await expect(page.locator('html')).toHaveAttribute('data-copied', EMAIL);
      } else {
        await expect(card(page)).toContainText('Copying is blocked');
        expect(await page.evaluate(() => String(window.getSelection()).trim())).toBe(EMAIL);
      }
    });
  }

  test('the mouse opens the letter', async ({ page }) => {
    await flyTo(page, 'post-office');
    await enterButton(page).click();
    await expect(page.locator('html[data-post-office="ready"]')).toBeAttached({ timeout: 20_000 });
    const { width, height } = page.viewportSize()!;
    const letter = await findPointer(page, Array.from({ length: 8 }, (_, i) => [width / 2, height * (0.48 + i * 0.01)]));
    await page.mouse.click(...letter);
    await expect(card(page).getByRole('heading', { name: 'Email' })).toBeVisible();
  });

  test('Escape closes the card, then leaves', async ({ page }) => {
    await flyTo(page, 'post-office');
    await enterButton(page).press('Enter');
    await page.getByRole('button', { name: 'GitHub: See my code' }).press('Enter');
    await expect(card(page)).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(card(page)).toHaveCount(0);
    await expect(leaveButton(page)).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(leaveButton(page)).toHaveCount(0);
    await expect(enterButton(page)).toBeVisible();
  });

  test('the door leads in and Back leads out', async ({ page }) => {
    await flyTo(page, 'post-office');
    const before = await scrollY(page);
    const { width, height } = page.viewportSize()!;
    // The door stands just left of the middle of the last view.
    const heights = [0.56, 0.6, 0.64, 0.68];
    const door = await findPointer(page, heights.flatMap((y) => [0.48, 0.46].map((x): [number, number] => [width * x, height * y])));
    await page.mouse.click(...door);
    await expect(leaveButton(page)).toBeVisible();

    await page.goBack();
    await expect(leaveButton(page)).toHaveCount(0);
    await expect(enterButton(page)).toBeVisible();
    expect(await scrollY(page)).toBe(before);
    expect(new URL(page.url()).hash).toBe('');
  });
});

test('contact links are read without WebGL', async ({ page }, info) => {
  test.skip(info.project.name !== 'no-webgl');
  await page.goto('/town');
  const record = page.getByRole('region', { name: 'Post office: contact' });
  await expect(record).toContainText('Want to talk about a role');
  await expect(record.getByRole('link', { name: EMAIL })).toHaveAttribute('href', `mailto:${EMAIL}`);
  await expect(record.getByRole('link', { name: 'See my code' })).toHaveAttribute('href', /github\.com/);
  await expect(record.getByRole('link', { name: 'Connect' })).toHaveAttribute('href', /linkedin\.com/);
  await expect(enterButton(page)).toHaveCount(0);
});
