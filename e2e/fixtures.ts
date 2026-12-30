import type { Page } from '@playwright/test';
import { expect } from '@playwright/test';
import { REST, type Stage } from '../src/components/town/journey';

/** Opens the town and scrolls to where a stage is best seen. */
export async function flyTo(page: Page, stage: Stage): Promise<void> {
  if (new URL(page.url()).pathname !== '/') await page.goto('/');
  await expect(page.locator('html[data-town="ready"]')).toBeAttached({ timeout: 20_000 });
  await expect(page.locator('#loader')).toHaveCount(0, { timeout: 40_000 });
  await page.evaluate((progress) => {
    const root = document.documentElement;
    window.scrollTo(0, progress * (root.scrollHeight - window.innerHeight));
  }, REST[stage]);
  await expect(page.locator(`html[data-stage="${stage}"]`)).toBeAttached({ timeout: 20_000 });
}

/** The first of these points where the mouse turns into a pointer. */
export async function findPointer(page: Page, points: number[][]): Promise<[number, number]> {
  for (const [x, y] of points) {
    await page.mouse.move(x, y);
    await page.waitForTimeout(250);
    if ((await page.evaluate(() => document.body.style.cursor)) === 'pointer') return [x, y];
  }
  throw new Error('Nothing to click was found');
}

/** Asserts that the page is no wider than the viewport. */
export async function expectNoSideScroll(page: Page): Promise<void> {
  const { scrollWidth, clientWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
}

/** Starts collecting console errors and uncaught page errors. Read the live array at the end. */
export function collectConsoleErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('pageerror', (error) => {
    errors.push(error.message);
  });
  return errors;
}
