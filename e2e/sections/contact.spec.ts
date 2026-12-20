import { expect, test } from '@playwright/test';
import contactData from '../../src/data/contact.json' with { type: 'json' };
import { boxOf, collectConsoleErrors, expectNoSideScroll, gotoHome, scrollToSection } from '../fixtures';

test('contact icons remain readable, reachable and contained in the last Section', async ({ page }) => {
  const errors = collectConsoleErrors(page);
  await gotoHome(page);
  const contact = page.getByRole('region', { name: 'Wheek at Me Contact', exact: true });
  await expect(page.locator('main > section').last()).toHaveAttribute('id', 'contact');
  await expect(page.locator('[data-cage-floor]')).toHaveCount(1);

  for (const presentation of ['Day', 'Night', 'Plain Mode']) {
    if (presentation === 'Night') {
      await page.evaluate(() => { document.documentElement.dataset.mood = 'night'; });
    }
    if (presentation === 'Plain Mode') {
      await page.getByRole('button', { name: 'Skip the hay' }).click();
    }
    await scrollToSection(page, 'contact');
    const boxes = [];
    for (const link of contactData.links) {
      const anchor = contact.getByRole('link', { name: link.accessibleName, exact: true });
      await expect(anchor).toHaveText(link.label);
      await expect(anchor).toHaveAttribute('href', link.href);
      await expect(anchor.locator('svg[aria-hidden="true"]')).toBeVisible();
      const box = await boxOf(anchor);
      expect(box.height).toBeGreaterThanOrEqual(44);
      boxes.push(box);
    }
    if (page.viewportSize()!.width === 375) {
      expect(boxes[2].y).toBeGreaterThan(boxes[0].y);
    }
    await expectNoSideScroll(page);
    if (presentation === 'Plain Mode') {
      await expect(contact.locator('[data-cage-floor]')).toBeHidden();
    } else {
      const floor = await boxOf(contact.locator('[data-cage-floor]'));
      const footer = await boxOf(contact.locator('footer'));
      expect(floor.y).toBeGreaterThanOrEqual(Math.max(...boxes.map((box) => box.y + box.height)));
      expect(floor.y + floor.height).toBeLessThanOrEqual(footer.y);
    }
  }

  await contact.getByRole('link', { name: 'Andrew on GitHub', exact: true }).focus();
  await page.keyboard.press('Tab');
  await expect(contact.getByRole('link', { name: 'Email Andrew', exact: true })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(contact.getByRole('link', { name: 'Andrew on LinkedIn', exact: true })).toBeFocused();
  expect(errors).toEqual([]);
});
