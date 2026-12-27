import type { Locator, Page } from '@playwright/test';
import { expect } from '@playwright/test';
import { REST, type Stage } from '../src/components/town/journey';

export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Loads the page and waits until the stage island reports `ready` or `off`. */
export async function gotoHome(page: Page): Promise<void> {
  await page.goto('/');
  await page.waitForFunction(() => {
    const stage = document.documentElement.dataset.stage;
    return stage === 'ready' || stage === 'off';
  });
}

/** Native scroll to the Section, with no anchor jump and no URL change. */
export async function scrollToSection(page: Page, id: string): Promise<void> {
  await page.evaluate((sectionId) => {
    const section = document.getElementById(sectionId);
    if (!section) throw new Error(`No Section with id "${sectionId}"`);
    section.scrollIntoView({ behavior: 'instant', block: 'start' });
  }, id);
}

/** Opens the town and scrolls to where a stage is best seen. */
export async function flyTo(page: Page, stage: Stage): Promise<void> {
  if (new URL(page.url()).pathname !== '/town') await page.goto('/town');
  await expect(page.locator('html[data-town="ready"]')).toBeAttached({ timeout: 20_000 });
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

function installFrameCounter(): void {
  const w = window as unknown as { __frameCount?: number; __frameCounterInstalled?: boolean };
  if (w.__frameCounterInstalled) return;
  w.__frameCounterInstalled = true;
  w.__frameCount = 0;
  const original = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = (callback) => {
    w.__frameCount = (w.__frameCount ?? 0) + 1;
    return original(callback);
  };
}

/**
 * Counts `requestAnimationFrame` calls over `ms`. The wrapper is installed through an init
 * script, so later navigations are counted from the start, and on the current page too.
 */
export async function countFrames(page: Page, ms: number): Promise<number> {
  await page.addInitScript(installFrameCounter);
  await page.evaluate(installFrameCounter);
  const before = await page.evaluate(
    () => (window as unknown as { __frameCount: number }).__frameCount,
  );
  await page.waitForTimeout(ms);
  const after = await page.evaluate(
    () => (window as unknown as { __frameCount: number }).__frameCount,
  );
  return after - before;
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

/** The element's bounding box in page coordinates. Fails if the element is not rendered. */
export async function boxOf(locator: Locator): Promise<Box> {
  const box = await locator.boundingBox();
  if (!box) throw new Error('Element has no bounding box');
  return box;
}

/** Parses the `data-drawn-box` attribute ("x y width height") the stage sets on a drawn element. */
export async function drawnBox(locator: Locator): Promise<Box | null> {
  const value = await locator.getAttribute('data-drawn-box');
  if (value === null) return null;
  const parts = value.split(' ').map(Number);
  if (parts.length !== 4 || parts.some((part) => !Number.isFinite(part))) {
    throw new Error(`Malformed data-drawn-box: "${value}"`);
  }
  const [x, y, width, height] = parts;
  return { x, y, width, height };
}
