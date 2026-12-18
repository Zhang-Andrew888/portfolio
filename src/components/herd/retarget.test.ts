import { describe, expect, it } from 'vitest';
import {
  HIDDEN,
  hutchTarget,
  pagePoint,
  placeInView,
  placeTarget,
  retargetOnPlaceInView,
  retargetOnResize,
  type RetargetContext,
} from './retarget';
import { projectedPiggieBounds, type PiggieTarget } from './settleSpot';
import type { Rect, Viewport } from './stage';
import { sampleTrajectory } from './trajectory';

const DESKTOP: Viewport = { width: 1280, height: 800 };
const NARROWER: Viewport = { width: 1100, height: 800 };
const PHONE: Viewport = { width: 375, height: 812 };

const HUTCH_AREA: Rect = { left: 700, right: 1232, top: 120, bottom: 312 };
const HUTCH_CONTENT: Rect = { left: 96, right: 672, top: 100, bottom: 345 };

function layout(viewport: Viewport) {
  const wide = viewport.width >= 768;
  const left = wide ? 48 : 16;
  const content = (top: number, bottom: number, inset = 0): Rect => ({
    left,
    right: viewport.width - left - (wide ? inset : 0),
    top,
    bottom,
  });
  return {
    hutch: { area: { ...HUTCH_AREA, left: Math.min(HUTCH_AREA.left, viewport.width - 200), right: viewport.width - left }, content: HUTCH_CONTENT },
    places: {
      hutch: { section: { left, right: viewport.width - left, top: 0, bottom: 736 }, content: HUTCH_CONTENT },
      about: { section: { left, right: viewport.width - left, top: 736, bottom: 1500 }, content: content(790, 1500, 208) },
      projects: { section: { left, right: viewport.width - left, top: 1500, bottom: 2800 }, content: content(1560, 2800, 208) },
    },
  };
}

function contextFor(viewport: Viewport, poses: RetargetContext['poses'] = [null, null], scrollY = 0): RetargetContext {
  const { hutch, places } = layout(viewport);
  return { viewport, scrollY, hutch, places, columns: Object.values(places).map(({ content }) => content), poses };
}

function settledAt(placeId: 'about' | 'projects', viewport: Viewport, scrollY: number): PiggieTarget {
  const place = layout(viewport).places[placeId];
  return placeTarget(placeId, place.section, place.content, viewport, scrollY);
}

function intersects(a: Rect, b: Rect): boolean {
  return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
}

describe('retargeting the Herd when the page changes size', () => {
  it('places Piggies nothing has placed yet in The Hutch', () => {
    const next = retargetOnResize([HIDDEN, HIDDEN], contextFor(DESKTOP));
    for (const piggie of next) {
      expect(piggie.placeId).toBe('hutch');
      expect(piggie.visible).toBe(true);
      expect(piggie.trajectory).toBeUndefined();
    }
  });

  it('keeps a Piggie settled at a Place at that Place, with no straight-line move, when the layout is unchanged', () => {
    const about = settledAt('about', DESKTOP, 700);
    const hutch = hutchTarget(1, HUTCH_AREA, HUTCH_CONTENT, DESKTOP);
    const current: [PiggieTarget, PiggieTarget] = [about, hutch];

    // A new Rect for the Herd area, as every resize observer callback makes, changes nothing.
    const next = retargetOnResize(current, contextFor(DESKTOP, [null, null], 700));
    expect(next).toBe(current);
  });

  it('keeps the Place, and plans a route from the sampled pose, when a resize really moves the spot', () => {
    const about = settledAt('about', DESKTOP, 700);
    expect(about.visible).toBe(true);
    const sampled = { x: about.x, y: about.y, scale: about.scale };
    const [first, second] = retargetOnResize(
      [about, hutchTarget(1, HUTCH_AREA, HUTCH_CONTENT, DESKTOP)],
      contextFor(NARROWER, [sampled, null], 700),
    );

    expect(first.placeId).toBe('about');
    expect(second.placeId).toBe('hutch');
    // Never the bare lerp: the move follows a planned route that starts where the Piggie is.
    expect(first.visible).toBe(true);
    expect(first.trajectory).toBeDefined();
    expect(first.trajectory![0]).toEqual(sampled);
    const columns = contextFor(NARROWER).columns;
    for (let step = 0; step <= 200; step += 1) {
      const point = pagePoint(sampleTrajectory(first.trajectory!, step / 200), NARROWER);
      const bounds = projectedPiggieBounds(point, point.scale, NARROWER);
      for (const content of columns) expect(intersects(bounds, content), `step ${step}`).toBe(false);
    }
  });

  it('keeps a Piggie hidden at a Place when a phone-width resize leaves no free margin', () => {
    const about = settledAt('about', DESKTOP, 700);
    const [first] = retargetOnResize(
      [about, hutchTarget(1, HUTCH_AREA, HUTCH_CONTENT, DESKTOP)],
      contextFor(PHONE, [{ x: about.x, y: about.y, scale: about.scale }, null], 700),
    );
    expect(first.placeId).toBe('about');
    expect(first.visible).toBe(false);
    expect(first.trajectory).toBeUndefined();
  });

  it('never sends a Piggie at a Place back to The Hutch', () => {
    const projects = settledAt('projects', DESKTOP, 1500);
    const current: [PiggieTarget, PiggieTarget] = [hutchTarget(0, HUTCH_AREA, HUTCH_CONTENT, DESKTOP), projects];
    for (const viewport of [DESKTOP, NARROWER, PHONE]) {
      const next = retargetOnResize(current, contextFor(viewport, [null, { x: projects.x, y: projects.y, scale: projects.scale }], 1500));
      expect(next[1].placeId).toBe('projects');
    }
  });

  it('settles a Place that has scrolled away beside its own heading, not at the edge of the screen', () => {
    const place = layout(DESKTOP).places.projects;
    const scrolled = placeTarget('projects', place.section, place.content, DESKTOP, 0);
    const near = placeTarget('projects', place.section, place.content, DESKTOP, 1500);
    expect(pagePoint(scrolled, DESKTOP).y).toBeCloseTo(pagePoint(near, DESKTOP).y, 3);
  });

  it('glides within The Hutch’s Herd area when only the area moved', () => {
    const hutch = hutchTarget(0, HUTCH_AREA, HUTCH_CONTENT, DESKTOP);
    const moved = { ...layout(DESKTOP), hutch: { area: { ...HUTCH_AREA, top: HUTCH_AREA.top + 24, bottom: HUTCH_AREA.bottom + 24 }, content: HUTCH_CONTENT } };
    const context = { ...contextFor(DESKTOP, [{ x: hutch.x, y: hutch.y, scale: hutch.scale }, null]), hutch: moved.hutch };
    const [first] = retargetOnResize([hutch, hutchTarget(1, HUTCH_AREA, HUTCH_CONTENT, DESKTOP)], context);
    expect(first.placeId).toBe('hutch');
    expect(first.y).not.toBe(hutch.y);
  });
});

describe('the Herd following the Visitor to a Place', () => {
  it('sends only the Piggie assigned to the Place that came into view', () => {
    const hutch = hutchTarget(0, HUTCH_AREA, HUTCH_CONTENT, DESKTOP);
    const about = settledAt('about', DESKTOP, 700);
    const projects = placeTarget('projects', layout(DESKTOP).places.projects.section, layout(DESKTOP).places.projects.content, DESKTOP, 1500);
    const [first, second] = retargetOnPlaceInView([hutch, about], 'projects', contextFor(DESKTOP, [{ x: hutch.x, y: hutch.y, scale: hutch.scale }, null], 1500));

    expect(first.placeId).toBe('projects');
    expect(first.visible).toBe(projects.visible);
    expect(second).toBe(about);
  });

  it('brings every Piggie that is away back to its own spot in The Hutch', () => {
    const projects = settledAt('projects', DESKTOP, 1500);
    const about = settledAt('about', DESKTOP, 700);
    const poses: RetargetContext['poses'] = [
      { x: projects.x, y: projects.y, scale: projects.scale },
      { x: about.x, y: about.y, scale: about.scale },
    ];
    const next = retargetOnPlaceInView([projects, about], 'hutch', contextFor(DESKTOP, poses, 0));

    expect(next.map(({ placeId }) => placeId)).toEqual(['hutch', 'hutch']);
    expect(next[0].x).not.toBe(next[1].x);
    for (const piggie of next) {
      expect(piggie.visible).toBe(true);
      expect(piggie.trajectory !== undefined || piggie.snap === true).toBe(true);
    }
  });

  it('leaves Piggies already in The Hutch where they are when it comes into view', () => {
    const current: [PiggieTarget, PiggieTarget] = [
      hutchTarget(0, HUTCH_AREA, HUTCH_CONTENT, DESKTOP),
      hutchTarget(1, HUTCH_AREA, HUTCH_CONTENT, DESKTOP),
    ];
    expect(retargetOnPlaceInView(current, 'hutch', contextFor(DESKTOP))).toBe(current);
  });

  it('jumps, with no in-flight path across content, when no safe route home exists', () => {
    const about = settledAt('about', DESKTOP, 700);
    // At phone width the edge gutters are too narrow for any route around the content.
    const [first] = retargetOnPlaceInView(
      [about, hutchTarget(1, HUTCH_AREA, HUTCH_CONTENT, DESKTOP)],
      'hutch',
      contextFor(PHONE, [{ x: about.x, y: about.y, scale: about.scale }, null]),
    );
    expect(first.placeId).toBe('hutch');
    expect(first.visible).toBe(true);
    expect(first.trajectory).toBeUndefined();
    expect(first.snap).toBe(true);
  });

  it('jumps when the Piggie’s own content is unknown, rather than easing across the page', () => {
    const away: PiggieTarget = { x: 3, y: -4, scale: 0.1, visible: true, placeId: 'gone' };
    const [first] = retargetOnPlaceInView([away, away], 'hutch', contextFor(DESKTOP));
    expect(first.snap).toBe(true);
    expect(first.trajectory).toBeUndefined();
  });
});

describe('which Place is in view', () => {
  const VIEWPORT_HEIGHT = 812;

  it('counts a Section taller than four screens once enough of the screen shows it', () => {
    const loft = (top: number) => [{ id: 'projects', top, bottom: top + 3136 }];
    expect(placeInView(loft(-1200), VIEWPORT_HEIGHT)).toBe('projects');
    expect(placeInView(loft(0), VIEWPORT_HEIGHT)).toBe('projects');
    // Only its first 100px show: not yet.
    expect(placeInView(loft(VIEWPORT_HEIGHT - 100), VIEWPORT_HEIGHT)).toBeNull();
    expect(placeInView(loft(VIEWPORT_HEIGHT - 250), VIEWPORT_HEIGHT)).toBe('projects');
  });

  it('counts a Section on a short screen, such as a phone held sideways', () => {
    expect(placeInView([{ id: 'projects', top: -600, bottom: 2536 }], 375)).toBe('projects');
  });

  it('picks the short Section at the foot of the page over the tall one above it', () => {
    expect(
      placeInView(
        [
          { id: 'interests', top: -300, bottom: 500 },
          { id: 'contact', top: 500, bottom: 800 },
        ],
        800,
      ),
    ).toBe('contact');
  });

  it('picks the later Section when two share the screen equally, and none when nothing shows', () => {
    expect(
      placeInView(
        [
          { id: 'about', top: -400, bottom: 400 },
          { id: 'projects', top: 400, bottom: 1200 },
        ],
        800,
      ),
    ).toBe('projects');
    expect(placeInView([{ id: 'about', top: 900, bottom: 1700 }], 800)).toBeNull();
  });
});
