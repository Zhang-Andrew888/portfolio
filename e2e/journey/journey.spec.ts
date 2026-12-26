import { expect, test, type Browser, type Page, type TestInfo } from '@playwright/test';
import { createVitest } from 'vitest/node';
import { CAGE_PROPS } from '../../src/components/props/registry';
import Placeholder from '../../src/components/props/Placeholder';
import HideyHouse from '../../src/components/props/home/HideyHouse';
import HayRack from '../../src/components/props/hay-loft/HayRack';
import TunnelAndBall from '../../src/components/props/playpen/TunnelAndBall';
import Mailbox from '../../src/components/props/wheek/Mailbox';
import about from '../../src/data/about.json' with { type: 'json' };
import contact from '../../src/data/contact.json' with { type: 'json' };
import interests from '../../src/data/interests.json' with { type: 'json' };
import projects from '../../src/data/projects.json' with { type: 'json' };
import { PROJECT_SOURCE_LABEL } from '../../src/data/site';
import {
  boxOf,
  collectConsoleErrors,
  countFrames,
  drawnBox,
  expectNoSideScroll,
  gotoHome,
  scrollToSection,
} from '../fixtures';

const SECTION_IDS = ['home', 'projects', 'interests', 'contact'] as const;
type SectionId = (typeof SECTION_IDS)[number];
const DECOR = '[data-prop-slot], [data-cage-floor]';
const REAL_PROPS = {
  home: HideyHouse,
  projects: HayRack,
  interests: TunnelAndBall,
  contact: Mailbox,
} as const;
// PR #80: the first Cage Prop draw compiles shaders in software WebGL.
const FIRST_DRAW_MS = 3000;

interface StateChange {
  id: string;
  state: string;
  at: number;
}

interface OccurrenceRead {
  label: string;
  total: number;
  seen: number[];
}

interface Journey {
  states: StateChange[];
  contactAt: number | null;
  escaped: string[];
  occurrences: Record<string, OccurrenceRead>;
}

declare global {
  interface Window {
    __journey: Journey;
  }
}

function webglProject(name: string): boolean {
  return name !== 'no-webgl';
}

/** Records stage state transitions and drawn-box escapes without requesting frames. */
async function observeJourney(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const journey: Journey = { states: [], contactAt: null, escaped: [], occurrences: {} };
    window.__journey = journey;
    const idOf = (element: Element) => element.getAttribute('data-prop-slot') ?? 'herd';
    const recordState = (element: Element, state: string | null) => {
      if (!state) return;
      const id = idOf(element);
      if (journey.states.filter((entry) => entry.id === id).at(-1)?.state !== state) {
        journey.states.push({ id, state, at: performance.now() });
      }
    };
    new MutationObserver((records) => {
      for (const [index, record] of records.entries()) {
        const element = record.target as Element;
        const attribute = record.attributeName!;
        if (attribute !== 'data-drawn-box') {
          const next = records.slice(index + 1).find((candidate) =>
            candidate.target === element && candidate.attributeName === attribute);
          recordState(element, next ? next.oldValue : element.getAttribute(attribute));
          continue;
        }
        const value = element.getAttribute(attribute);
        if (!value) continue;
        const [x, y, width, height] = value.split(' ').map(Number);
        const slot = element.getBoundingClientRect();
        if (
          ![x, y, width, height].every(Number.isFinite)
          || width <= 0
          || height <= 0
          || x < slot.left - 1
          || y < slot.top - 1
          || x + width > slot.right + 1
          || y + height > slot.bottom + 1
        ) {
          journey.escaped.push(`${idOf(element)}: ${value}`);
        }
      }
    }).observe(document, {
      subtree: true,
      attributes: true,
      attributeOldValue: true,
      attributeFilter: ['data-prop-state', 'data-herd-state', 'data-drawn-box'],
    });
    const markContact = () => {
      if (journey.contactAt !== null) return;
      const rect = document.getElementById('contact')?.getBoundingClientRect();
      if (!rect) return;
      const visible = Math.max(0, Math.min(rect.bottom, innerHeight) - Math.max(rect.top, 0));
      if (visible >= Math.min(innerHeight / 3, rect.height)) {
        journey.contactAt = performance.now();
      }
    };
    window.addEventListener('scroll', markContact, { passive: true });
    markContact();
  });
}

async function journeyOf(page: Page): Promise<Journey> {
  return page.evaluate(() => window.__journey);
}

function statesOf(journey: Journey, id: string): string[] {
  return journey.states.filter((entry) => entry.id === id).map((entry) => entry.state);
}

async function expectCollapsed(page: Page): Promise<void> {
  await expect(page.locator('canvas')).toHaveCount(0);
  expect(
    await page.locator(DECOR).evaluateAll((elements) =>
      elements.map((element) => element.getBoundingClientRect().height),
    ),
  ).toEqual([0, 0, 0, 0, 0]);
}

async function expectDrawnInside(page: Page): Promise<void> {
  for (const element of await page.locator(DECOR).all()) {
    const box = await boxOf(element);
    const viewport = page.viewportSize()!;
    if (box.height === 0 || box.y >= viewport.height || box.y + box.height <= 0) continue;
    await expect.poll(async () => {
      const drawn = await drawnBox(element);
      const slot = await boxOf(element);
      if (!drawn || drawn.width <= 0 || drawn.height <= 0) return false;
      return (
        drawn.x >= slot.x - 1
        && drawn.y >= slot.y - 1
        && drawn.x + drawn.width <= slot.x + slot.width + 1
        && drawn.y + drawn.height <= slot.y + slot.height + 1
      );
    }).toBe(true);
  }
}

async function rememberVisibleContent(page: Page): Promise<void> {
  await page.evaluate(() => {
    const clipBox = (element: Element) => {
      let left = 0;
      let top = 0;
      let right = innerWidth;
      let bottom = innerHeight;
      for (let node: Element | null = element; node; node = node.parentElement) {
        const style = getComputedStyle(node);
        const clipsX = style.overflowX !== 'visible';
        const clipsY = style.overflowY !== 'visible';
        if (!clipsX && !clipsY) continue;
        const clip = node.getBoundingClientRect();
        if (clipsX) {
          left = Math.max(left, clip.left);
          right = Math.min(right, clip.right);
        }
        if (clipsY) {
          top = Math.max(top, clip.top);
          bottom = Math.min(bottom, clip.bottom);
        }
      }
      return { left, top, right, bottom };
    };
    const fullyExposed = (rect: DOMRect, clip: { left: number; top: number; right: number; bottom: number }) => (
      rect.width > 0
      && rect.height > 0
      && rect.left >= clip.left - 0.5
      && rect.top >= clip.top - 0.5
      && rect.right <= clip.right + 0.5
      && rect.bottom <= clip.bottom + 0.5
    );
    const root = document.querySelector('main');
    if (!root) return;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT);
    let index = 0;
    while (walker.nextNode()) {
      const node = walker.currentNode as Element;
      if (node.closest('script, style, noscript, template, .habitat-decor, [aria-hidden="true"]')) continue;
      const image = node instanceof HTMLImageElement ? node : null;
      const ownText = [...node.childNodes]
        .filter((child) => child.nodeType === Node.TEXT_NODE)
        .map((child) => child.textContent?.trim() ?? '')
        .filter(Boolean)
        .join(' ');
      if (!image && !ownText) continue;
      const key = `occ-${index}`;
      index += 1;
      const label = image ? image.alt : ownText;
      if (!(node instanceof HTMLElement) && !(node instanceof SVGElement)) continue;
      // https://developer.mozilla.org/en-US/docs/Web/API/Element/checkVisibility
      if (!node.checkVisibility({
        opacityProperty: true,
        visibilityProperty: true,
        contentVisibilityAuto: true,
      })) {
        window.__journey.occurrences[key] ??= { label, total: 1, seen: [] };
        continue;
      }
      const clip = clipBox(node);
      // https://developer.mozilla.org/en-US/docs/Web/API/Range/getClientRects
      const range = document.createRange();
      if (!image) range.selectNodeContents(node);
      const rects = [...(image ? image.getClientRects() : range.getClientRects())]
        .filter((rect) => rect.width > 0 && rect.height > 0);
      const record = window.__journey.occurrences[key] ?? { label, total: Math.max(rects.length, 1), seen: [] };
      record.total = Math.max(record.total, rects.length, 1);
      rects.forEach((rect, fragment) => {
        if (fullyExposed(rect, clip) && !record.seen.includes(fragment)) record.seen.push(fragment);
      });
      window.__journey.occurrences[key] = record;
    }
  });
}

interface ContentItem {
  key: string;
  label: string;
}

async function listContentOccurrences(page: Page): Promise<ContentItem[]> {
  return page.evaluate(() => {
    const root = document.querySelector('main');
    if (!root) return [];
    const items: { key: string; label: string }[] = [];
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT);
    let index = 0;
    while (walker.nextNode()) {
      const node = walker.currentNode as Element;
      if (node.closest('script, style, noscript, template, .habitat-decor, [aria-hidden="true"]')) continue;
      const image = node instanceof HTMLImageElement ? node : null;
      const ownText = [...node.childNodes]
        .filter((child) => child.nodeType === Node.TEXT_NODE)
        .map((child) => child.textContent?.trim() ?? '')
        .filter(Boolean)
        .join(' ');
      if (!image && !ownText) continue;
      items.push({ key: `occ-${index}`, label: image ? image.alt : ownText });
      index += 1;
    }
    return items;
  });
}

/** Static HTML inventory from a page that never runs scripts or the WebGL fallback. */
async function captureStaticBaseline(browser: Browser, testInfo: TestInfo): Promise<ContentItem[]> {
  const context = await browser.newContext({
    javaScriptEnabled: false,
    viewport: testInfo.project.use.viewport,
    baseURL: testInfo.project.use.baseURL,
  });
  const staticPage = await context.newPage();
  try {
    await staticPage.goto('/');
    await expect(staticPage.locator('main')).toBeVisible();
    return await listContentOccurrences(staticPage);
  } finally {
    await context.close();
  }
}

async function expectAllContentRead(page: Page, baseline: ContentItem[]): Promise<void> {
  const journey = await journeyOf(page);
  const live = await listContentOccurrences(page);
  expect(live, 'fallback keeps the baseline content').toEqual(baseline);
  expect(baseline.length).toBeGreaterThan(0);
  for (const item of baseline) {
    const record = journey.occurrences[item.key];
    expect(record, `Visitor reads every fragment of ${item.label}`).toBeTruthy();
    expect(record!.label).toBe(item.label);
    expect(record!.seen.slice().sort((a, b) => a - b), `Visitor reads every fragment of ${item.label}`)
      .toEqual(Array.from({ length: record!.total }, (_, fragment) => fragment));
  }
}

function statesAfter(journey: Journey, id: string, boundary: number): string[] {
  return journey.states.slice(boundary).filter((entry) => entry.id === id).map((entry) => entry.state);
}

function lastStateBefore(journey: Journey, id: string, boundary: number): string | undefined {
  return journey.states.slice(0, boundary).filter((entry) => entry.id === id).at(-1)?.state;
}

function followsOrder(states: string[], expected: string[]): boolean {
  let index = 0;
  for (const state of states) {
    if (state === expected[index]) index += 1;
    if (index === expected.length) return true;
  }
  return false;
}

async function sectionInView(page: Page, id: SectionId): Promise<boolean> {
  return page.evaluate((sectionId) => {
    const section = document.getElementById(sectionId);
    if (!section) return false;
    const rect = section.getBoundingClientRect();
    const visible = Math.max(0, Math.min(rect.bottom, innerHeight) - Math.max(rect.top, 0));
    return visible >= Math.min(innerHeight / 3, rect.height);
  }, id);
}

/** Slow native wheel scroll. Waits for each in-view Prop Slot to show when WebGL is on. */
async function slowScroll(page: Page, direction: 1 | -1, webgl: boolean): Promise<Set<SectionId>> {
  const viewport = page.viewportSize()!;
  const step = Math.max(64, Math.round(viewport.height / 8));
  const visited = new Set<SectionId>();
  await page.mouse.move(viewport.width / 2, viewport.height / 2);
  let previous = await page.evaluate(() => window.scrollY);
  for (let turn = 0; turn < 320; turn++) {
    await expectNoSideScroll(page);
    await rememberVisibleContent(page);
    if (webgl) {
      for (const id of SECTION_IDS) {
        if (!(await sectionInView(page, id))) continue;
        visited.add(id);
        await expect(page.locator(`[data-prop-slot="${id}"]`)).toHaveAttribute(
          'data-prop-state',
          'shown',
          { timeout: FIRST_DRAW_MS },
        );
      }
      await expectDrawnInside(page);
    } else {
      for (const id of SECTION_IDS) {
        if (await sectionInView(page, id)) visited.add(id);
      }
      await expectCollapsed(page);
    }
    const atEnd = await page.evaluate((down) => (
      down
        ? Math.ceil(window.scrollY + innerHeight) >= document.documentElement.scrollHeight - 1
        : window.scrollY === 0
    ), direction === 1);
    if (atEnd) {
      expect([...visited].sort(), 'slow scroll visits every Section').toEqual([...SECTION_IDS].sort());
      return visited;
    }
    await page.mouse.wheel(0, direction * step);
    await expect.poll(async () => direction * ((await page.evaluate(() => window.scrollY)) - previous), {
      message: 'native scrolling must keep moving',
      timeout: FIRST_DRAW_MS,
    }).toBeGreaterThan(0);
    await page.waitForTimeout(160);
    previous = await page.evaluate(() => window.scrollY);
  }
  throw new Error(`Native scroll did not reach the ${direction === 1 ? 'bottom' : 'top'}`);
}

async function jumpToContact(page: Page): Promise<void> {
  const nav = page.getByRole('navigation', { name: 'Sections', exact: true });
  const menu = nav.getByRole('button', { name: 'Menu', exact: true });
  if (await menu.isVisible()) await menu.click();
  await nav.getByRole('link', { name: 'Contact', exact: true }).click();
  await expect(page).toHaveURL(/#contact$/);
}

async function expectContactLinks(page: Page): Promise<void> {
  const region = page.locator('#contact');
  for (const link of contact.links) {
    const anchor = region.getByRole('link', { name: link.accessibleName, exact: true });
    await expect(anchor).toBeVisible();
    await expect(anchor).toHaveAttribute('href', link.href);
    await expect(anchor).toContainText(link.label);
  }
}

async function expectProjectLinks(page: Page): Promise<void> {
  for (const project of projects) {
    const article = page.getByRole('article').filter({
      has: page.getByRole('heading', { name: project.name, exact: true }),
    });
    if (project.sourceUrl) {
      await expect(article.getByRole('link', { name: `${PROJECT_SOURCE_LABEL} code for ${project.name}` }))
        .toHaveAttribute('href', project.sourceUrl);
    } else {
      await expect(article.getByRole('link')).toHaveCount(0);
    }
  }
}

async function expectHerdEntry(): Promise<void> {
  const vitest = await createVitest({
    watch: false,
    config: false,
    include: ['e2e/journey/herd-entry-check.ts'],
  });
  try {
    await vitest.start();
    const files = vitest.state.getFiles();
    expect(files.length).toBe(1);
    expect(files[0]?.result?.state).toBe('pass');
  } finally {
    await vitest.close();
  }
}

test('the Cage Prop registry has no placeholders', async () => {
  expect(Object.keys(CAGE_PROPS).sort()).toEqual([...SECTION_IDS].sort());
  for (const id of SECTION_IDS) {
    expect(CAGE_PROPS[id].id).toBe(id);
    expect(CAGE_PROPS[id].Component).toBe(REAL_PROPS[id]);
    expect(CAGE_PROPS[id].Component).not.toBe(Placeholder);
  }
  await expectHerdEntry();
});

test('a Visitor slowly scrolls through the real Cage Props and Herd, then returns without another arrival', async ({
  page,
  browser,
}, testInfo) => {
  test.setTimeout(240_000);
  const errors = collectConsoleErrors(page);
  const webgl = webglProject(testInfo.project.name);
  const baseline = await captureStaticBaseline(browser, testInfo);
  await observeJourney(page);
  await gotoHome(page);
  await expect(page.locator('html')).toHaveAttribute('data-stage', webgl ? 'ready' : 'off');
  await expect(page.locator('[data-prop-slot]')).toHaveCount(SECTION_IDS.length);
  await expect(page.locator('[data-cage-floor]')).toHaveCount(1);
  if (webgl) {
    await expect(page.locator('[data-prop-slot="home"]')).toHaveAttribute('data-prop-state', 'shown', {
      timeout: FIRST_DRAW_MS,
    });
  } else {
    await expectCollapsed(page);
  }

  await slowScroll(page, 1, webgl);
  if (webgl) {
    await expect(page.locator('[data-cage-floor]')).toHaveAttribute('data-herd-state', 'lingering', {
      timeout: FIRST_DRAW_MS,
    });
  }
  const afterDown = await journeyOf(page);
  await expectAllContentRead(page, baseline);
  await expect(page.getByRole('img', { name: about.photo.alt, exact: true })).toBeVisible();
  for (const interest of interests) {
    if (interest.excerpt.kind === 'photo') {
      await expect(page.getByRole('img', { name: interest.excerpt.alt, exact: true })).toBeVisible();
    }
  }
  await expectProjectLinks(page);
  await expectContactLinks(page);

  if (webgl) {
    const floor = page.locator('[data-cage-floor]');
    for (const id of SECTION_IDS) {
      expect(statesOf(afterDown, id), `${id} is shown on the way down`).toContain('shown');
    }
    expect(statesOf(afterDown, 'herd')).toEqual(['away', 'arriving', 'lingering']);
    expect(afterDown.contactAt).not.toBeNull();
    const lingering = afterDown.states.find((entry) => entry.id === 'herd' && entry.state === 'lingering')!;
    expect(lingering.at).toBeGreaterThanOrEqual(afterDown.contactAt!);
    expect(lingering.at - afterDown.contactAt!).toBeLessThanOrEqual(FIRST_DRAW_MS);
    expect(afterDown.escaped).toEqual([]);

    const downBoundary = afterDown.states.length;
    await slowScroll(page, -1, webgl);
    await expect(floor).toHaveAttribute('data-herd-state', 'paused');
    await expect(page.locator('[data-prop-slot="home"]')).toHaveAttribute('data-prop-state', 'shown', {
      timeout: FIRST_DRAW_MS,
    });
    const afterUp = await journeyOf(page);
    for (const id of SECTION_IDS) {
      const start = lastStateBefore(afterDown, id, downBoundary);
      const upward = statesAfter(afterUp, id, downBoundary);
      expect(
        start === 'shown' || upward.includes('shown'),
        `${id} is shown during the upward scroll: start=${start} up=${upward.join(',')}`,
      ).toBe(true);
      if (start === 'shown') {
        expect(
          followsOrder(upward, ['sinking', 'hidden']),
          `${id} sinks and hides during the upward scroll: ${upward.join(',')}`,
        ).toBe(true);
      } else if (await sectionInView(page, id)) {
        expect(
          followsOrder(upward, ['popping', 'shown']),
          `${id} pops up again and stays shown at the top: ${upward.join(',')}`,
        ).toBe(true);
      } else {
        expect(
          followsOrder(upward, ['popping', 'shown', 'sinking', 'hidden']),
          `${id} pops, shows, sinks and hides during the upward scroll: ${upward.join(',')}`,
        ).toBe(true);
      }
    }

    await slowScroll(page, 1, webgl);
    await expect(floor).toHaveAttribute('data-herd-state', 'lingering', { timeout: FIRST_DRAW_MS });
    const returned = await journeyOf(page);
    expect(statesOf(returned, 'herd')).toEqual(['away', 'arriving', 'lingering', 'paused', 'lingering']);
    for (const id of SECTION_IDS) {
      if (lastStateBefore(afterDown, id, downBoundary) !== 'shown') continue;
      const returning = statesAfter(returned, id, downBoundary);
      expect(
        followsOrder(returning, ['sinking', 'hidden', 'popping', 'shown']),
        `${id} sinks, hides, pops and shows across the return journey: ${returning.join(',')}`,
      ).toBe(true);
    }
    expect(returned.escaped).toEqual([]);
  } else {
    await expectCollapsed(page);
    await slowScroll(page, -1, webgl);
    await expectAllContentRead(page, baseline);
    await expectProjectLinks(page);
    await scrollToSection(page, 'contact');
    await expectContactLinks(page);
    await expectCollapsed(page);
  }

  await expect(page.locator('main')).toContainText('Wheek at Me');
  await expectNoSideScroll(page);
  expect(errors).toEqual([]);
});

test('a nav jump shows the mailbox and Plain Mode off, on, then off keeps pop-ups working', async ({
  page,
}, testInfo) => {
  test.setTimeout(120_000);
  const errors = collectConsoleErrors(page);
  const webgl = webglProject(testInfo.project.name);
  await observeJourney(page);
  await gotoHome(page);
  await expect(page.locator('html')).toHaveAttribute('data-stage', webgl ? 'ready' : 'off');
  const content = () => page.locator('main').innerText();
  const original = await content();
  const toggle = page.getByRole('button', { name: 'Skip the hay', exact: true });
  await expect(toggle).toHaveAttribute('aria-pressed', 'false');

  const jumpedAt = await page.evaluate(() => performance.now());
  await jumpToContact(page);
  await expect(page.getByRole('heading', { name: 'Wheek at Me', exact: true })).toBeInViewport();
  if (webgl) {
    const mailbox = page.locator('[data-prop-slot="contact"]');
    await expect(mailbox).toHaveAttribute('data-prop-state', 'shown', { timeout: FIRST_DRAW_MS });
    // A settle timer can mark shown without a later frame, and a popping draw can leave a stale box.
    await mailbox.evaluate((slot) => {
      delete (slot as HTMLElement).dataset.drawnBox;
    });
    await expect.poll(async () => {
      const drawn = await drawnBox(mailbox);
      const slot = await boxOf(mailbox);
      if (!drawn || drawn.width <= 0 || drawn.height <= 0) return false;
      return (
        drawn.x >= slot.x - 1
        && drawn.y >= slot.y - 1
        && drawn.x + drawn.width <= slot.x + slot.width + 1
        && drawn.y + drawn.height <= slot.y + slot.height + 1
      );
    }, { timeout: FIRST_DRAW_MS }).toBe(true);
    const drawnAt = await page.evaluate(() => performance.now());
    expect(drawnAt - jumpedAt).toBeLessThanOrEqual(FIRST_DRAW_MS);
    await expectDrawnInside(page);
  } else {
    await expectCollapsed(page);
  }

  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('html')).toHaveAttribute('data-plain', 'true');
  await expectCollapsed(page);
  expect(await content()).toBe(original);

  const remountAt = (await journeyOf(page)).states.length;
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('html')).toHaveAttribute('data-stage', webgl ? 'ready' : 'off');
  expect(await content()).toBe(original);
  for (const id of SECTION_IDS) {
    await scrollToSection(page, id);
    if (webgl) {
      const slot = page.locator(`[data-prop-slot="${id}"]`);
      await expect(slot).toHaveAttribute('data-prop-state', 'shown', { timeout: FIRST_DRAW_MS });
      await expectDrawnInside(page);
      const states = (await journeyOf(page)).states
        .slice(remountAt)
        .filter((entry) => entry.id === id)
        .map((entry) => entry.state);
      expect(states, `${id} pops up after Plain Mode ends`).toEqual(
        expect.arrayContaining(['popping', 'shown']),
      );
    } else {
      await expectCollapsed(page);
    }
    await expectNoSideScroll(page);
  }
  expect((await journeyOf(page)).escaped).toEqual([]);
  expect(errors).toEqual([]);
});

test.describe('the journey with reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('shows still Cage Props and the Herd directly and requests zero frames over two still seconds', async ({
    page,
  }, testInfo) => {
    test.setTimeout(180_000);
    const errors = collectConsoleErrors(page);
    const webgl = webglProject(testInfo.project.name);
    await observeJourney(page);
    await gotoHome(page);
    await expect(page.locator('html')).toHaveAttribute('data-stage', webgl ? 'ready' : 'off');

    await slowScroll(page, 1, webgl);
    if (webgl) {
      const journey = await journeyOf(page);
      for (const id of SECTION_IDS) {
        const states = statesOf(journey, id);
        expect(states).toContain('shown');
        expect(states.every((state) => state === 'hidden' || state === 'shown')).toBe(true);
      }
      expect(statesOf(journey, 'herd')).toEqual(['still']);
      expect(journey.escaped).toEqual([]);
    } else {
      await expectCollapsed(page);
    }

    for (const id of SECTION_IDS) {
      await scrollToSection(page, id);
      if (webgl) {
        await expect(page.locator(`[data-prop-slot="${id}"]`)).toHaveAttribute('data-prop-state', 'shown');
        await expectDrawnInside(page);
        if (id === 'contact') {
          const floor = page.locator('[data-cage-floor]');
          await floor.scrollIntoViewIfNeeded();
          await expect(floor).toHaveAttribute('data-herd-state', 'still');
          await expectDrawnInside(page);
        }
      } else {
        await expectCollapsed(page);
      }
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(500);
      expect(await countFrames(page, 2000), `${id} stays still`).toBe(0);
    }
    await expectNoSideScroll(page);
    expect(errors).toEqual([]);
  });
});
