import { expect, test, type Page } from '@playwright/test';
import { collectConsoleErrors, expectNoSideScroll, findPointer, flyTo } from '../fixtures';

const enterButton = (page: Page) => page.getByRole('button', { name: 'Enter the workstation' });
const leaveButton = (page: Page) => page.getByRole('button', { name: 'Leave' });
const card = (page: Page) => page.locator('.room-card');
const scrollY = (page: Page) => page.evaluate(() => Math.round(window.scrollY));

test.describe('workstation', () => {
  // The software renderer draws both scenes slowly.
  test.slow();
  test.use({ contextOptions: { reducedMotion: 'reduce' } });

  test.beforeEach(async ({}, info) => {
    test.skip(info.project.name === 'no-webgl');
  });

  test('enter, read projects and a skill board, and leave by button', async ({ page }) => {
    const errors = collectConsoleErrors(page);
    await flyTo(page, 'workstation');
    const before = await scrollY(page);

    await enterButton(page).click();
    await expect(leaveButton(page)).toBeFocused();
    expect(new URL(page.url()).hash).toBe('#workstation');

    await page.getByRole('button', { name: 'Ember' }).press('Enter');
    await expect(card(page)).toContainText('wildfire');
    await expect(card(page).getByRole('link', { name: 'Source code for Ember' })).toHaveAttribute('href', /^https:\/\/github\.com\//);
    await expectNoSideScroll(page);

    // This one has no public source.
    await page.getByRole('button', { name: 'Mavuno' }).press('Enter');
    await expect(card(page)).toContainText('Hack4Impact client project');
    await expect(card(page).getByRole('list', { name: 'Tech stack' }).getByRole('listitem')).toHaveText(['Supabase', 'TypeScript', 'React', 'Express']);
    await expectNoSideScroll(page);
    await expect(card(page).getByRole('link')).toHaveCount(0);

    await page.getByRole('button', { name: 'Skills: Languages' }).press('Enter');
    await expect(card(page).getByRole('listitem')).toHaveText(['TypeScript', 'Python', 'Java', 'C', 'Rust', 'OCaml']);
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

  test('the mouse opens a project', async ({ page }) => {
    await flyTo(page, 'workstation');
    await enterButton(page).click();
    await expect(page.locator('html[data-workstation="ready"]')).toBeAttached({ timeout: 40_000 });
    const { width, height } = page.viewportSize()!;
    // Burger.AI stands in the middle of the bench.
    const model = await findPointer(page, Array.from({ length: 8 }, (_, i) => [width / 2, height * (0.45 + i * 0.02)]));
    await page.mouse.click(...model);
    await expect(card(page).getByRole('heading', { name: 'Burger.AI' })).toBeVisible();
  });

  test('a click outside closes the card, but a drag does not', async ({ page }) => {
    await flyTo(page, 'workstation');
    await enterButton(page).click();
    await expect(page.locator('html[data-workstation="ready"]')).toBeAttached({ timeout: 40_000 });
    await page.getByRole('button', { name: 'Skills: ML' }).press('Enter');
    await card(page).getByRole('heading').click();
    await expect(card(page)).toBeVisible();

    // The top right corner holds only the ceiling.
    const x = page.viewportSize()!.width - 8;
    await page.mouse.move(x, 8);
    await page.mouse.down();
    await page.mouse.move(x - 60, 8, { steps: 4 });
    await page.mouse.up();
    await expect(card(page)).toBeVisible();

    await page.mouse.click(x, 8);
    await expect(card(page)).toHaveCount(0);
    await expect(leaveButton(page)).toBeVisible();
  });

  test('Escape closes the card, then leaves', async ({ page }) => {
    await flyTo(page, 'workstation');
    await enterButton(page).press('Enter');
    await page.getByRole('button', { name: 'Skills: ML' }).press('Enter');
    await expect(card(page)).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(card(page)).toHaveCount(0);
    await expect(leaveButton(page)).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(leaveButton(page)).toHaveCount(0);
    await expect(enterButton(page)).toBeVisible();
  });

  test('the door leads in and Back leads out', async ({ page }) => {
    await flyTo(page, 'workstation');
    const before = await scrollY(page);
    const { width, height } = page.viewportSize()!;
    // The door stands right of the middle of the last view.
    const door = await findPointer(page, Array.from({ length: 12 }, (_, i) => [width * (0.54 + i * 0.015), height * 0.57]));
    await page.mouse.click(...door);
    await expect(leaveButton(page)).toBeVisible();

    await page.goBack();
    await expect(leaveButton(page)).toHaveCount(0);
    await expect(enterButton(page)).toBeVisible();
    expect(await scrollY(page)).toBe(before);
    expect(new URL(page.url()).hash).toBe('');
  });
});

test('projects and skills are read without WebGL', async ({ page }, info) => {
  test.skip(info.project.name !== 'no-webgl');
  await page.goto('/');
  const record = page.getByRole('region', { name: 'Workstation: projects and skills' });
  for (const name of ['Ember', 'Burger.AI', 'Waldo Guidewire Policy', 'Mavuno', "Anabel's Grocery", 'AnyCard', 'Menuvo']) {
    await expect(record.getByRole('heading', { name })).toBeVisible();
  }
  await expect(record).toContainText('Federated Learning');
  await expect(enterButton(page)).toHaveCount(0);
});
