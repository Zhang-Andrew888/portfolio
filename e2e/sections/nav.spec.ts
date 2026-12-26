import { expect, test, type Page } from '@playwright/test';
import { boxOf, collectConsoleErrors, expectNoSideScroll, gotoHome } from '../fixtures';

const NAV_LINKS = ['Home', 'Projects', 'Interests', 'Contact'] as const;
const SECTION_HEADINGS = [
  { id: 'home', name: 'Andrew Zhang' },
  { id: 'projects', name: 'The Hay Loft' },
  { id: 'interests', name: 'The Playpen' },
  { id: 'contact', name: 'Wheek at Me' },
] as const;

function navOf(page: Page) {
  return page.getByRole('navigation', { name: 'Sections', exact: true });
}

function isPhone(page: Page): boolean {
  return (page.viewportSize()?.width ?? 0) < 768;
}

async function openMenu(page: Page) {
  const nav = navOf(page);
  const menu = nav.getByRole('button', { name: 'Menu', exact: true });
  await menu.click();
  await expect(menu).toHaveAttribute('aria-expanded', 'true');
  for (const name of NAV_LINKS) {
    await expect(nav.getByRole('link', { name, exact: true })).toBeVisible();
  }
  return { nav, menu };
}

test.describe('phone hamburger menu', () => {
  test.beforeEach(async ({ page }) => {
    test.skip(!isPhone(page), 'hamburger menu is phone-only');
  });

  test('opens and closes by click', async ({ page }) => {
    const errors = collectConsoleErrors(page);
    await gotoHome(page);
    const nav = navOf(page);
    const menu = nav.getByRole('button', { name: 'Menu', exact: true });
    await expect(menu).toBeVisible();
    await expect(menu).toHaveAttribute('aria-expanded', 'false');
    await expect(nav.getByRole('link', { name: 'Home', exact: true })).toBeHidden();

    await openMenu(page);
    await menu.click();
    await expect(menu).toHaveAttribute('aria-expanded', 'false');
    await expect(nav.getByRole('link', { name: 'Home', exact: true })).toBeHidden();
    await expectNoSideScroll(page);
    expect(errors).toEqual([]);
  });

  test('closes when a Visitor chooses a link', async ({ page }) => {
    const errors = collectConsoleErrors(page);
    await gotoHome(page);
    const { nav, menu } = await openMenu(page);
    await nav.getByRole('link', { name: 'Projects', exact: true }).click();
    await expect(page).toHaveURL(/#projects$/);
    await expect(menu).toHaveAttribute('aria-expanded', 'false');
    await expect(nav.getByRole('link', { name: 'Projects', exact: true })).toBeHidden();
    await expect(page.getByRole('heading', { name: 'The Hay Loft', exact: true })).toBeInViewport();
    expect(errors).toEqual([]);
  });

  test('closes on Escape and returns focus to the Menu button', async ({ page }) => {
    const errors = collectConsoleErrors(page);
    await gotoHome(page);
    const { nav, menu } = await openMenu(page);
    await nav.getByRole('link', { name: 'Home', exact: true }).focus();
    await page.keyboard.press('Escape');
    await expect(menu).toHaveAttribute('aria-expanded', 'false');
    await expect(nav.getByRole('link', { name: 'Home', exact: true })).toBeHidden();
    await expect(menu).toBeFocused();
    expect(errors).toEqual([]);
  });

  test('closes on a click outside the header', async ({ page }) => {
    const errors = collectConsoleErrors(page);
    await gotoHome(page);
    const { nav, menu } = await openMenu(page);
    await page.getByRole('heading', { name: 'About', exact: true }).click();
    await expect(menu).toHaveAttribute('aria-expanded', 'false');
    await expect(nav.getByRole('link', { name: 'Home', exact: true })).toBeHidden();
    expect(errors).toEqual([]);
  });

  test('closes when a Visitor taps a header action while the menu is open', async ({ page }) => {
    const errors = collectConsoleErrors(page);
    await gotoHome(page);
    const { nav, menu } = await openMenu(page);
    const plain = page.getByRole('button', { name: 'Skip the hay', exact: true });
    await plain.click();
    await expect(plain).toHaveAttribute('aria-pressed', 'true');
    await expect(menu).toHaveAttribute('aria-expanded', 'false');
    await expect(nav.getByRole('link', { name: 'Home', exact: true })).toBeHidden();
    expect(errors).toEqual([]);
  });
});

test.describe('desktop nav', () => {
  test.beforeEach(async ({ page }) => {
    test.skip(isPhone(page), 'inline links are desktop-only');
  });

  test('shows the four Section links inline and no Menu button', async ({ page }) => {
    const errors = collectConsoleErrors(page);
    await gotoHome(page);
    const nav = navOf(page);
    await expect(nav.getByRole('button', { name: 'Menu', exact: true })).toBeHidden();
    for (const name of NAV_LINKS) {
      await expect(nav.getByRole('link', { name, exact: true })).toBeVisible();
    }
    await expectNoSideScroll(page);
    expect(errors).toEqual([]);
  });
});

test.describe('nav without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('shows the four Section links inline and every Section', async ({ page }) => {
    const errors = collectConsoleErrors(page);
    await page.goto('/');
    const nav = navOf(page);
    await expect(nav.getByRole('button', { name: 'Menu', exact: true })).toBeHidden();
    for (const name of NAV_LINKS) {
      await expect(nav.getByRole('link', { name, exact: true })).toBeVisible();
    }
    if (isPhone(page)) {
      const home = await boxOf(nav.getByRole('link', { name: 'Home', exact: true }));
      const projects = await boxOf(nav.getByRole('link', { name: 'Projects', exact: true }));
      expect(projects.x).toBeGreaterThan(home.x + home.width - 1);
      expect(Math.abs(projects.y - home.y)).toBeLessThan(home.height);
    }
    for (const section of SECTION_HEADINGS) {
      await expect(page.locator(`#${section.id}`).getByRole('heading', { name: section.name, exact: true })).toBeVisible();
    }
    await expectNoSideScroll(page);
    expect(errors).toEqual([]);
  });
});
