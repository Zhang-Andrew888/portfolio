import { expect, test, type Page } from '@playwright/test';
import { gotoHome, scrollToSection } from '../fixtures';

const SLOTS = ['home', 'projects', 'interests', 'contact'] as const;
type SlotId = (typeof SLOTS)[number];

// The first draw of a prop compiles shaders, which alone takes about a second under software WebGL.
const PROP_STATE_TIMEOUT = 3000;

test.beforeEach(({}, testInfo) => {
  test.skip(testInfo.project.name === 'no-webgl', 'the pop-up needs WebGL');
});

const slotState = (page: Page, slot: SlotId) =>
  page.locator(`[data-prop-slot="${slot}"]`).getAttribute('data-prop-state');

/** The id of the Section that holds the slot. */
function sectionIdOf(page: Page, slot: SlotId): Promise<string> {
  return page.evaluate((id) => {
    const section = document
      .querySelector(`[data-prop-slot="${id}"]`)
      ?.closest('section');
    if (!section?.id) throw new Error(`No Section holds the "${id}" slot`);
    return section.id;
  }, slot);
}

/** How much of the slot's Section is on screen, as a fraction of the viewport height. */
function visibleFraction(page: Page, slot: SlotId): Promise<number> {
  return page.evaluate((id) => {
    const section = document.querySelector(`[data-prop-slot="${id}"]`)?.closest('section');
    if (!section) throw new Error(`No Section holds the "${id}" slot`);
    const rect = section.getBoundingClientRect();
    const visible = Math.max(0, Math.min(rect.bottom, innerHeight) - Math.max(rect.top, 0));
    return visible / innerHeight;
  }, slot);
}

/** Scrolls to the slot's Section, then checks every slot against how much of its Section is on screen. */
async function scrollAndCheck(page: Page, target: SlotId): Promise<void> {
  await scrollToSection(page, await sectionIdOf(page, target));
  await expect(page.locator(`[data-prop-slot="${target}"]`)).toHaveAttribute(
    'data-prop-state',
    'shown',
    { timeout: PROP_STATE_TIMEOUT },
  );
  for (const slot of SLOTS) {
    const fraction = await visibleFraction(page, slot);
    // Between a tenth and a third of the viewport is the gap that stops flicker: either state may hold.
    if (fraction >= 1 / 3) {
      await expect(page.locator(`[data-prop-slot="${slot}"]`)).toHaveAttribute(
        'data-prop-state',
        'shown',
        { timeout: PROP_STATE_TIMEOUT },
      );
    } else if (fraction < 1 / 10) {
      await expect(page.locator(`[data-prop-slot="${slot}"]`)).toHaveAttribute(
        'data-prop-state',
        'hidden',
        { timeout: PROP_STATE_TIMEOUT },
      );
    }
  }
}

test.describe('the Cage Prop pop-up', () => {
  test('pops up as each Section enters view and sinks as it leaves, scrolling down and back up', async ({
    page,
  }) => {
    await gotoHome(page);
    await expect(page.locator('html')).toHaveAttribute('data-stage', 'ready');

    for (const slot of SLOTS) await scrollAndCheck(page, slot);
    for (const slot of [...SLOTS].reverse()) await scrollAndCheck(page, slot);
  });

  test('a nav jump to #contact shows the Wheek at Me Cage Prop', async ({ page }) => {
    await gotoHome(page);
    await expect(page.locator('html')).toHaveAttribute('data-stage', 'ready');
    expect(await slotState(page, 'contact')).toBe('hidden');

    const toggle = page.locator('[data-nav-toggle]');
    if (await toggle.isVisible()) await toggle.click();
    await page.locator('[data-site-header] a[href="#contact"]').click();

    await expect(page.locator('[data-prop-slot="contact"]')).toHaveAttribute(
      'data-prop-state',
      'shown',
      { timeout: PROP_STATE_TIMEOUT },
    );
  });
});

test.describe('the Cage Prop pop-up with reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('shows each Cage Prop without ever popping', async ({ page }) => {
    // Records every state a slot reports from before the first frame, so a brief `popping` cannot be missed.
    await page.addInitScript(() => {
      const seen = new Set<string>();
      (window as unknown as { __propStates: Set<string> }).__propStates = seen;
      new MutationObserver((records) => {
        for (const record of records) {
          const value = (record.target as HTMLElement).getAttribute('data-prop-state');
          if (value) seen.add(value);
        }
      }).observe(document, {
        subtree: true,
        attributes: true,
        attributeFilter: ['data-prop-state'],
      });
    });

    await gotoHome(page);
    await expect(page.locator('html')).toHaveAttribute('data-stage', 'ready');

    for (const slot of SLOTS) await scrollAndCheck(page, slot);
    for (const slot of [...SLOTS].reverse()) await scrollAndCheck(page, slot);

    const seen = await page.evaluate(() =>
      [...(window as unknown as { __propStates: Set<string> }).__propStates],
    );
    expect(seen).toContain('shown');
    expect(seen).not.toContain('popping');
    expect(seen).not.toContain('sinking');
  });
});
