import { describe, it, expect } from 'vitest';
import aboutData from '../../data/about.json';
import contactData from '../../data/contact.json';
import interestsData from '../../data/interests.json';
import projectsData from '../../data/projects.json';
import type { Footprint, HabitatAreaId, HabitatLayout } from './contracts';
import {
  contentFromData,
  createHabitatLayout,
  getHabitatLayout,
  getHabitatObject,
  validateHabitatLayout,
  type HabitatContent,
} from './layout';
import { matFootprint } from './ActivityBlockout';
import { mailboxDoorSpace } from './ContactBlockout';
import { loftSpan, PICTURE_SIZE } from './ProjectLoftBlockout';
import { PROXIES, proxyFootprint } from './ScalePiggies';

const content = contentFromData();
const layout = createHabitatLayout(content);

const AREAS: HabitatAreaId[] = ['home', 'projects', 'interests', 'contact'];
// Front is +Z and right is +X in the initial overview.
const QUADRANTS: Record<HabitatAreaId, { x: -1 | 1; z: -1 | 1 }> = {
  home: { x: -1, z: 1 },
  projects: { x: -1, z: -1 },
  interests: { x: 1, z: -1 },
  contact: { x: 1, z: 1 },
};

function overlap(a: Footprint, b: Footprint): boolean {
  return a.minX < b.maxX && b.minX < a.maxX && a.minZ < b.maxZ && b.minZ < a.maxZ;
}

function clone(source: HabitatLayout): HabitatLayout {
  return JSON.parse(JSON.stringify(source)) as HabitatLayout;
}

describe('the Habitat layout bindings', () => {
  it('binds every Project, Interest, experience entry and contact link in content order', () => {
    const ids = layout.objects.map((object) => object.id);
    const projects = [...projectsData].sort((a, b) => a.order - b.order);
    expect(ids.filter((id) => id.startsWith('project:'))).toEqual(
      projects.map((project) => `project:${project.id}`),
    );
    expect(ids.filter((id) => id.startsWith('interest:'))).toEqual(
      interestsData.map((interest) => `interest:${interest.id}`),
    );
    expect(ids.filter((id) => id.startsWith('experience:'))).toEqual(
      aboutData.experience.map((_, index) => `experience:${index}`),
    );
    for (const link of contactData.links) expect(ids).toContain(`contact:${link.id}`);
    for (const fixed of ['home:portrait', 'home:notebook', 'contact:mailbox']) {
      expect(ids).toContain(fixed);
    }
  });

  it('gives every object a unique id and a finite rest transform', () => {
    const ids = layout.objects.map((object) => object.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const object of layout.objects) {
      expect(object.rest.position.every(Number.isFinite)).toBe(true);
      expect(Number.isFinite(object.rest.rotationY)).toBe(true);
    }
  });

  it('lets a consumer find an object by id, and rejects an unknown id', () => {
    const first = layout.objects[0];
    expect(getHabitatObject(layout, first.id)).toBe(first);
    expect(() => getHabitatObject(layout, 'project:no-such-project')).toThrow(/no-such-project/);
  });

  it('is immutable and consistent, and the shared snapshot is the validated one', () => {
    expect(Object.isFrozen(layout)).toBe(true);
    expect(Object.isFrozen(layout.objects)).toBe(true);
    expect(Object.isFrozen(layout.objects[0].rest.position)).toBe(true);
    expect(getHabitatLayout()).toBe(getHabitatLayout());
  });
});

describe('the Home blockout bindings', () => {
  const home = layout.objects.filter((object) => object.area === 'home');

  it('reserves a front-left hideaway whose entrance faces the front, clear of the corridor', () => {
    const hideaway = getHabitatObject(layout, 'home:hideaway');
    expect(hideaway.area).toBe('home');
    expect(hideaway.rest.rotationY).toBe(0);
    expect(hideaway.footprint).not.toBeNull();
    expect(hideaway.rest.position[0]).toBeLessThan(0);
    expect(hideaway.rest.position[2]).toBeGreaterThan(0);
  });

  it('holds the portrait, the notebook, the hideaway and one postcard per experience entry', () => {
    const postcards = home.filter((object) => object.id.startsWith('experience:'));
    expect(postcards.map((object) => object.label)).toEqual(
      aboutData.experience.map((entry) => `${entry.role}, ${entry.organization}`),
    );
    for (const fixed of ['home:portrait', 'home:notebook', 'home:hideaway']) {
      expect(home.map((object) => object.id)).toContain(fixed);
    }
  });

  it('keeps the hideaway off the notebook', () => {
    const hideaway = getHabitatObject(layout, 'home:hideaway').footprint;
    const notebook = getHabitatObject(layout, 'home:notebook').footprint;
    if (!hideaway || !notebook) throw new Error('expected footprints');
    expect(overlap(hideaway, notebook)).toBe(false);
  });
});

describe('the Hay Loft blockout bindings', () => {
  const pictures = layout.objects.filter((object) => object.id.startsWith('project:'));
  const projects = [...projectsData].sort((a, b) => a.order - b.order);

  it('hangs one labelled picture per Project, left to right in Project order', () => {
    expect(pictures.map((object) => object.label)).toEqual(projects.map((project) => project.name));
    const xs = pictures.map((object) => object.rest.position[0]);
    expect(xs).toEqual([...xs].sort((a, b) => a - b));
  });

  it('gives every picture the same height and wall, with room between neighbours', () => {
    expect(new Set(pictures.map((object) => object.rest.position[1])).size).toBe(1);
    expect(new Set(pictures.map((object) => object.rest.position[2])).size).toBe(1);
    for (const [a, b] of pictures.slice(1).map((object, i) => [pictures[i], object])) {
      expect(b.rest.position[0] - a.rest.position[0]).toBeGreaterThan(PICTURE_SIZE[0]);
    }
  });

  it('puts the supports and strings around every picture, inside the Hay Loft and off the corridor', () => {
    const span = loftSpan(pictures);
    const bounds = layout.areas.projects.bounds;
    for (const object of pictures) {
      const x = object.rest.position[0];
      expect(x - PICTURE_SIZE[0] / 2).toBeGreaterThan(span.minX);
      expect(x + PICTURE_SIZE[0] / 2).toBeLessThan(span.maxX);
      expect(span.stringY).toBeGreaterThan(object.rest.position[1] + PICTURE_SIZE[1] / 2);
    }
    expect(span.minX).toBeGreaterThanOrEqual(bounds.minX);
    expect(span.maxX).toBeLessThanOrEqual(bounds.maxX);
  });

  it('leaves the floor in front of the pictures free for one to move forward', () => {
    expect(layout.objects.filter((object) => object.area === 'projects' && object.footprint)).toEqual([]);
    const wallZ = pictures[0].rest.position[2];
    expect(layout.areas.projects.bounds.maxZ - wallZ).toBeGreaterThan(2);
  });
});

describe('the Playpen blockout bindings', () => {
  const tokens = layout.objects.filter((object) => object.id.startsWith('interest:'));

  it('holds one token per Interest, in Interest order', () => {
    expect(tokens.map((object) => object.label)).toEqual(interestsData.map((interest) => interest.name));
  });

  it('lays a fleece mat under every token, inside the Playpen and off the corridor', () => {
    const mat = matFootprint(tokens);
    for (const token of tokens) {
      const footprint = token.footprint;
      if (!footprint) throw new Error('expected a footprint');
      expect(footprint.minX).toBeGreaterThanOrEqual(mat.minX);
      expect(footprint.maxX).toBeLessThanOrEqual(mat.maxX);
      expect(footprint.minZ).toBeGreaterThanOrEqual(mat.minZ);
      expect(footprint.maxZ).toBeLessThanOrEqual(mat.maxZ);
    }
    const bounds = layout.areas.interests.bounds;
    expect(mat.minX).toBeGreaterThanOrEqual(bounds.minX);
    expect(mat.maxX).toBeLessThanOrEqual(bounds.maxX);
    expect(mat.minZ).toBeGreaterThanOrEqual(bounds.minZ);
    expect(mat.maxZ).toBeLessThanOrEqual(bounds.maxZ);
    for (const strip of layout.corridor) expect(overlap(mat, strip)).toBe(false);
  });
});

describe('the Wheek at Me blockout bindings', () => {
  const mailbox = getHabitatObject(layout, 'contact:mailbox');
  const envelopes = contactData.links.map((link) => getHabitatObject(layout, `contact:${link.id}`));

  it('attaches the mailbox to the right cage wall', () => {
    const footprint = mailbox.footprint;
    if (!footprint) throw new Error('expected a footprint');
    expect(footprint.maxX).toBe(layout.cage.width / 2);
  });

  it('holds an envelope for each contact link, on the mailbox front and apart from each other', () => {
    expect(envelopes).toHaveLength(3);
    const zs = envelopes.map((object) => object.rest.position[2]);
    expect(new Set(zs).size).toBe(3);
    for (const object of envelopes) {
      expect(object.rest.rotationY).toBe(mailbox.rest.rotationY);
      expect(object.rest.position[0]).toBe(mailbox.rest.position[0]);
    }
  });

  it('keeps room in front of the mailbox for its door to open, off the corridor and every other footprint', () => {
    const space = mailboxDoorSpace(mailbox.footprint as Footprint);
    expect(space.maxX).toBe((mailbox.footprint as Footprint).minX);
    expect(space.maxX - space.minX).toBeGreaterThan(0.5);
    for (const strip of layout.corridor) expect(overlap(space, strip)).toBe(false);
    for (const object of layout.objects) {
      if (object !== mailbox && object.footprint) expect(overlap(space, object.footprint)).toBe(false);
    }
  });
});

describe('the scale proxies', () => {
  const doorSpace = mailboxDoorSpace(getHabitatObject(layout, 'contact:mailbox').footprint as Footprint);

  it('shows exactly two guinea pigs', () => {
    expect(PROXIES).toHaveLength(2);
  });

  it('stands them on the floor inside the cage, clear of the corridor, every object and the mailbox door', () => {
    const [halfW, halfD] = [layout.cage.width / 2, layout.cage.depth / 2];
    for (const proxy of PROXIES) {
      const footprint = proxyFootprint(proxy);
      expect(footprint.minX).toBeGreaterThan(-halfW);
      expect(footprint.maxX).toBeLessThan(halfW);
      expect(footprint.minZ).toBeGreaterThan(-halfD);
      expect(footprint.maxZ).toBeLessThan(halfD);
      for (const strip of layout.corridor) expect(overlap(footprint, strip)).toBe(false);
      expect(overlap(footprint, doorSpace)).toBe(false);
      for (const object of layout.objects) {
        if (object.footprint) expect(overlap(footprint, object.footprint)).toBe(false);
      }
    }
  });

  it('keeps the two apart', () => {
    const [a, b] = PROXIES.map(proxyFootprint);
    expect(overlap(a, b)).toBe(false);
  });
});

describe('the Habitat layout space', () => {
  it('puts each area anchor in its own quadrant, inside the cage', () => {
    for (const id of AREAS) {
      const [x, , z] = layout.areas[id].anchor;
      expect(Math.sign(x)).toBe(QUADRANTS[id].x);
      expect(Math.sign(z)).toBe(QUADRANTS[id].z);
      expect(Math.abs(x)).toBeLessThan(layout.cage.width / 2);
      expect(Math.abs(z)).toBeLessThan(layout.cage.depth / 2);
    }
  });

  it('looks at the centre of the floor in the overview', () => {
    expect(layout.overview.target).toEqual([0, layout.cage.floorY, 0]);
  });

  it('keeps every footprint inside the cage, inside its own area, and out of the corridor', () => {
    for (const object of layout.objects) {
      if (!object.footprint) continue;
      const area = layout.areas[object.area].bounds;
      expect(object.footprint.minX).toBeGreaterThanOrEqual(area.minX);
      expect(object.footprint.maxX).toBeLessThanOrEqual(area.maxX);
      expect(object.footprint.minZ).toBeGreaterThanOrEqual(area.minZ);
      expect(object.footprint.maxZ).toBeLessThanOrEqual(area.maxZ);
      for (const strip of layout.corridor) expect(overlap(object.footprint, strip)).toBe(false);
    }
  });

  it('leaves a corridor that reaches every area and does not cross a footprint', () => {
    for (const id of AREAS) {
      const bounds = layout.areas[id].bounds;
      expect(layout.corridor.some((strip) => overlap(strip, expand(bounds, 0.01)))).toBe(true);
    }
    const [lengthwise, crosswise] = layout.corridor;
    expect(overlap(lengthwise, crosswise)).toBe(true);
  });

  it('does not stack two floor footprints on each other', () => {
    const occupied = layout.objects.flatMap((object) => (object.footprint ? [object.footprint] : []));
    for (const [i, a] of occupied.entries()) {
      for (const b of occupied.slice(i + 1)) expect(overlap(a, b)).toBe(false);
    }
  });
});

describe('validating the Habitat layout against content', () => {
  const small: HabitatContent = {
    projects: [{ id: 'a', label: 'A' }],
    interests: [{ id: 'b', label: 'B' }],
    experience: ['Role, Place'],
    contactLinks: [{ id: 'email', label: 'Email' }],
  };

  it('accepts a layout built from the content it is checked against', () => {
    expect(() => validateHabitatLayout(createHabitatLayout(small), small)).not.toThrow();
  });

  it('rejects a layout missing a binding the content requires', () => {
    const grown: HabitatContent = { ...small, projects: [...small.projects, { id: 'c', label: 'C' }] };
    expect(() => validateHabitatLayout(layoutFor(small), grown)).toThrow(/project:c/);
  });

  it('rejects an object that is not in the content', () => {
    const shrunk: HabitatContent = { ...small, interests: [] };
    expect(() => validateHabitatLayout(layoutFor(small), shrunk)).toThrow(/interest:b/);
  });

  it('rejects duplicate content ids rather than placing two objects together', () => {
    expect(() => createHabitatLayout({ ...small, projects: [...small.projects, ...small.projects] })).toThrow(/project:a/);
  });

  it('rejects a non-finite transform', () => {
    const broken = clone(layoutFor(small));
    broken.objects[0].rest.position = [Number.NaN, 0, 0];
    expect(() => validateHabitatLayout(broken, small)).toThrow(/finite/);
  });

  it('rejects a footprint that blocks the corridor', () => {
    const broken = clone(layoutFor(small));
    const target = broken.objects.find((object) => object.footprint);
    if (!target) throw new Error('expected a footprint');
    target.footprint = { minX: -0.2, maxX: 0.2, minZ: -0.2, maxZ: 0.2 };
    expect(() => validateHabitatLayout(broken, small)).toThrow(/corridor|outside/);
  });
});

function layoutFor(source: HabitatContent): HabitatLayout {
  return createHabitatLayout(source);
}

function expand(f: Footprint, by: number): Footprint {
  return { minX: f.minX - by, maxX: f.maxX + by, minZ: f.minZ - by, maxZ: f.maxZ + by };
}
