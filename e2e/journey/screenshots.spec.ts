import { mkdir, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { expect, test } from '@playwright/test';
import { boxOf, collectConsoleErrors, drawnBox, expectNoSideScroll } from '../fixtures';

const REVIEW_DIRECTORY = new URL('../../docs/reviews/cage-props/', import.meta.url);
const TARGETS = ['home', 'projects', 'interests', 'contact', 'herd'] as const;
const MOTION_MS = { home: 1750, projects: 750, interests: 2000, contact: 5850, herd: 4000 };

test.describe('Cage Prop and Herd review screenshots', () => {
  test.skip(process.env.REVIEW_SHOTS !== '1', 'capture only when REVIEW_SHOTS=1');
  test.beforeEach(({}, testInfo) => {
    test.skip(testInfo.project.name === 'no-webgl', 'visual review requires WebGL');
  });

  for (const pose of ['neutral', 'mid-motion'] as const) {
    for (const target of TARGETS) {
      test(`captures ${target}: ${pose}`, async ({ page }) => {
        test.setTimeout(180_000);
        const errors = collectConsoleErrors(page);
        const viewport = page.viewportSize()!;
        await mkdir(REVIEW_DIRECTORY, { recursive: true });
        await page.emulateMedia({ reducedMotion: pose === 'neutral' ? 'reduce' : 'no-preference' });
        // Freeze between frames, not by disabling animation: the actual Cage Props keep their poses.
        // https://playwright.dev/docs/clock#testing-with-predefined-time
        await page.clock.install({ time: new Date('2030-01-01T00:00:00Z') });
        await page.clock.pauseAt(new Date('2030-01-01T00:00:01Z'));

        const section = target === 'herd' ? 'contact' : target;
        await page.goto(`/#${section}`);
        await expect.poll(async () => {
          await page.clock.runFor(50);
          return page.locator('html').getAttribute('data-stage');
        }, { timeout: 15_000, intervals: [50] }).toBe('ready');
        const readyAt = await page.evaluate(() => performance.now());
        await page.evaluate(() => document.fonts.ready);

        const slot = page.locator(target === 'herd'
          ? '[data-cage-floor]'
          : `[data-prop-slot="${target}"]`);
        await slot.evaluate((element, isFloor) => {
          (isFloor ? element : element.closest('section')!)
            .scrollIntoView({ behavior: 'instant', block: isFloor ? 'center' : 'start' });
        }, target === 'herd');
        const state = target === 'herd' ? 'data-herd-state' : 'data-prop-state';
        const expected = target === 'herd' ? (pose === 'neutral' ? 'still' : 'lingering') : 'shown';
        await expect.poll(async () => {
          await page.clock.runFor(50);
          return slot.getAttribute(state);
        }, { timeout: 15_000, intervals: [50] }).toBe(expected);

        if (pose === 'mid-motion') {
          const elapsed = await page.evaluate(() => performance.now()) - readyAt;
          await page.clock.runFor(Math.max(32, MOTION_MS[target] - elapsed));
        } else {
          await page.clock.runFor(100);
        }
        await expect(slot).toBeInViewport({ ratio: 1 });
        const bounds = await boxOf(slot);
        const drawn = await drawnBox(slot);
        expect(drawn, `${target} has actually been drawn`).not.toBeNull();
        expect(drawn!.width).toBeGreaterThan(0);
        expect(drawn!.height).toBeGreaterThan(0);
        expect(drawn!.x).toBeGreaterThanOrEqual(bounds.x - 1);
        expect(drawn!.y).toBeGreaterThanOrEqual(bounds.y - 1);
        expect(drawn!.x + drawn!.width).toBeLessThanOrEqual(bounds.x + bounds.width + 1);
        expect(drawn!.y + drawn!.height).toBeLessThanOrEqual(bounds.y + bounds.height + 1);
        await expectNoSideScroll(page);

        const filename = `${target}-${viewport.width}x${viewport.height}-${pose}.png`;
        const path = fileURLToPath(new URL(filename, REVIEW_DIRECTORY));
        // The canvas is a fixed sibling of the Prop Slot, so capture the viewport, not the element.
        await page.screenshot({ path, scale: 'css', animations: 'allow' });
        const image = await readFile(path);
        expect(image.subarray(1, 4).toString()).toBe('PNG');
        expect(image.readUInt32BE(16)).toBe(viewport.width);
        expect(image.readUInt32BE(20)).toBe(viewport.height);
        expect(errors).toEqual([]);
      });
    }
  }
});
