import aboutData from '../../data/about.json';
import contactData from '../../data/contact.json';
import interestsData from '../../data/interests.json';
import projectsData from '../../data/projects.json';
import type {
  Footprint,
  HabitatAreaId,
  HabitatLayout,
  HabitatObjectRecord,
  WorldPoint,
} from './contracts';

/** The existing content the layout must bind, by id and in order. Labels come from the content, not new copy. */
export interface HabitatContent {
  projects: readonly { id: string; label: string }[];
  interests: readonly { id: string; label: string }[];
  /** One label per ordered experience entry, which have no ids of their own. */
  experience: readonly string[];
  contactLinks: readonly { id: string; label: string }[];
}

export function contentFromData(): HabitatContent {
  return {
    projects: [...projectsData]
      .sort((a, b) => a.order - b.order)
      .map((project) => ({ id: project.id, label: project.name })),
    interests: interestsData.map((interest) => ({ id: interest.id, label: interest.name })),
    experience: aboutData.experience.map((entry) => `${entry.role}, ${entry.organization}`),
    contactLinks: contactData.links.map((link) => ({ id: link.id, label: link.label })),
  };
}

// Provisional dimensions, in world units. Everything below is derived from these.
const WIDTH = 12;
const DEPTH = 9;
const HALF_WIDTH = WIDTH / 2;
const HALF_DEPTH = DEPTH / 2;
const CORRIDOR_HALF = 1.2;
const WALL_INSET = 0.05;
const FIXED_IDS = ['home:hideaway', 'home:portrait', 'home:notebook', 'contact:mailbox'] as const;

const CORRIDOR: HabitatLayout['corridor'] = [
  { minX: -CORRIDOR_HALF, maxX: CORRIDOR_HALF, minZ: -HALF_DEPTH, maxZ: HALF_DEPTH },
  { minX: -HALF_WIDTH, maxX: HALF_WIDTH, minZ: -CORRIDOR_HALF, maxZ: CORRIDOR_HALF },
];

// Front is +Z, right is +X: Home is front-left, Hay Loft back-left, Playpen back-right, Wheek at Me front-right.
const QUADRANTS: Record<HabitatAreaId, { x: -1 | 1; z: -1 | 1 }> = {
  home: { x: -1, z: 1 },
  projects: { x: -1, z: -1 },
  interests: { x: 1, z: -1 },
  contact: { x: 1, z: 1 },
};

function quadrantBounds({ x, z }: { x: -1 | 1; z: -1 | 1 }): Footprint {
  const [nearX, farX] = [CORRIDOR_HALF, HALF_WIDTH].map((value) => value * x).sort((a, b) => a - b);
  const [nearZ, farZ] = [CORRIDOR_HALF, HALF_DEPTH].map((value) => value * z).sort((a, b) => a - b);
  return { minX: nearX, maxX: farX, minZ: nearZ, maxZ: farZ };
}

function centre(bounds: Footprint): [number, number] {
  return [(bounds.minX + bounds.maxX) / 2, (bounds.minZ + bounds.maxZ) / 2];
}

function square(x: number, z: number, width: number, depth = width): Footprint {
  return { minX: x - width / 2, maxX: x + width / 2, minZ: z - depth / 2, maxZ: z + depth / 2 };
}

/** Spreads `count` positions evenly along `from` to `to`, centred when there is only one. */
function spread(count: number, from: number, to: number, index: number): number {
  return count === 1 ? (from + to) / 2 : from + ((to - from) * index) / (count - 1);
}

function deepFreeze<T>(value: T): T {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.freeze(value);
    for (const child of Object.values(value)) deepFreeze(child);
  }
  return value;
}

/** Builds the validated, frozen layout for the given content. Throws a developer error if it is not sound. */
export function createHabitatLayout(content: HabitatContent): HabitatLayout {
  const areas = Object.fromEntries(
    (Object.keys(QUADRANTS) as HabitatAreaId[]).map((id) => {
      const bounds = quadrantBounds(QUADRANTS[id]);
      const [x, z] = centre(bounds);
      return [id, { bounds, anchor: [x, 0.6, z] as WorldPoint }];
    }),
  ) as HabitatLayout['areas'];

  const objects: HabitatObjectRecord[] = [];
  const add = (
    id: string,
    area: HabitatAreaId,
    label: string,
    position: WorldPoint,
    rotationY: number,
    footprint: Footprint | null = null,
  ) => objects.push({ id, area, label, rest: { position, rotationY }, footprint });

  // Home, front-left: a hideaway facing the front, portrait and postcards on the left wall, the notebook in the corner.
  const [homeX, homeZ] = centre(areas.home.bounds);
  // The footprint takes in the entrance sign standing beside the doorway.
  const [hideX, hideZ] = [homeX, homeZ - 0.15];
  add('home:hideaway', 'home', 'Hideaway', [hideX, 0, hideZ], 0, {
    minX: hideX - 1.1,
    maxX: hideX + 2.1,
    minZ: hideZ - 0.7,
    maxZ: hideZ + 1.1,
  });
  const leftWall = -HALF_WIDTH + WALL_INSET;
  add('home:portrait', 'home', 'Portrait', [leftWall, 1.8, homeZ + 0.9], Math.PI / 2);
  add('home:notebook', 'home', 'Notebook', [homeX - 1.7, 0.05, HALF_DEPTH - 0.5], 0, square(homeX - 1.7, HALF_DEPTH - 0.5, 0.6, 0.5));
  content.experience.forEach((label, index) => {
    add(`experience:${index}`, 'home', label, [leftWall, 0.8, areas.home.bounds.minZ + 0.6 + index * 0.7], Math.PI / 2);
  });

  // Hay Loft, back-left: pictures in a row along the back wall at hanging height.
  const [loftMin, loftMax] = [areas.projects.bounds.minX + 0.8, areas.projects.bounds.maxX - 0.8];
  content.projects.forEach(({ id, label }, index) => {
    add(`project:${id}`, 'projects', label, [spread(content.projects.length, loftMin, loftMax, index), 1.6, -HALF_DEPTH + WALL_INSET], 0);
  });

  // Playpen, back-right: tokens in a grid of up to five columns on the mat.
  const [playX, playZ] = centre(areas.interests.bounds);
  const columns = 5;
  const rows = Math.ceil(content.interests.length / columns);
  const pitch = 0.8;
  content.interests.forEach(({ id, label }, index) => {
    const x = playX + ((index % columns) - (columns - 1) / 2) * pitch;
    const z = playZ + (Math.floor(index / columns) - (rows - 1) / 2) * pitch;
    add(`interest:${id}`, 'interests', label, [x, 0.05, z], 0, square(x, z, 0.5));
  });

  // Wheek at Me, front-right: the mailbox is on the right wall, with each envelope's slot inside it.
  const [, mailZ] = centre(areas.contact.bounds);
  const mailbox: Footprint = { minX: HALF_WIDTH - 0.8, maxX: HALF_WIDTH, minZ: mailZ - 0.4, maxZ: mailZ + 0.4 };
  add('contact:mailbox', 'contact', 'Mailbox', [HALF_WIDTH - 0.4, 0, mailZ], -Math.PI / 2, mailbox);
  content.contactLinks.forEach(({ id, label }, index) => {
    add(`contact:${id}`, 'contact', label, [HALF_WIDTH - 0.4, 1 + index * 0.02, mailZ + (index - (content.contactLinks.length - 1) / 2) * 0.15], -Math.PI / 2);
  });

  const layout: HabitatLayout = {
    revision: 1,
    cage: { width: WIDTH, depth: DEPTH, wallHeight: 0.6, floorY: 0 },
    corridor: CORRIDOR,
    areas,
    overview: { target: [0, 0, 0] },
    objects,
  };
  validateHabitatLayout(layout, content);
  return deepFreeze(layout);
}

function overlaps(a: Footprint, b: Footprint): boolean {
  return a.minX < b.maxX && b.minX < a.maxX && a.minZ < b.maxZ && b.minZ < a.maxZ;
}

/** Throws, naming the offending id, if the layout is not sound or does not bind exactly the given content. */
export function validateHabitatLayout(layout: HabitatLayout, content: HabitatContent): void {
  const ids = layout.objects.map((object) => object.id);
  const duplicate = ids.find((id, index) => ids.indexOf(id) !== index);
  if (duplicate) throw new Error(`Habitat layout has two objects with the id "${duplicate}".`);

  const required = [
    ...FIXED_IDS,
    ...content.projects.map(({ id }) => `project:${id}`),
    ...content.interests.map(({ id }) => `interest:${id}`),
    ...content.experience.map((_, index) => `experience:${index}`),
    ...content.contactLinks.map(({ id }) => `contact:${id}`),
  ];
  for (const id of required) {
    if (!ids.includes(id)) throw new Error(`Habitat layout has no binding for "${id}".`);
  }
  for (const id of ids) {
    if (!required.includes(id)) throw new Error(`Habitat layout binds "${id}", which is not in the content.`);
  }

  for (const object of layout.objects) {
    const numbers = [...object.rest.position, object.rest.rotationY, ...Object.values(object.footprint ?? {})];
    if (!numbers.every(Number.isFinite)) {
      throw new Error(`Habitat object "${object.id}" has a transform that is not finite.`);
    }
    const { footprint } = object;
    if (!footprint) continue;
    const bounds = layout.areas[object.area].bounds;
    if (footprint.minX < bounds.minX || footprint.maxX > bounds.maxX || footprint.minZ < bounds.minZ || footprint.maxZ > bounds.maxZ) {
      throw new Error(`Habitat object "${object.id}" has a footprint outside its ${object.area} area.`);
    }
    if (layout.corridor.some((strip) => overlaps(footprint, strip))) {
      throw new Error(`Habitat object "${object.id}" blocks the corridor.`);
    }
    const other = layout.objects.find((o) => o !== object && o.footprint && overlaps(footprint, o.footprint));
    if (other) throw new Error(`Habitat objects "${object.id}" and "${other.id}" overlap on the floor.`);
  }
}

/** The record for `id`. Throws for an id the layout does not bind, so a typo never lands at the origin. */
export function getHabitatObject(layout: HabitatLayout, id: string): HabitatObjectRecord {
  const found = layout.objects.find((object) => object.id === id);
  if (!found) throw new Error(`Habitat layout has no object "${id}".`);
  return found;
}

let shared: HabitatLayout | undefined;

/** The one validated layout for the portfolio's current content. */
export function getHabitatLayout(): HabitatLayout {
  shared ??= createHabitatLayout(contentFromData());
  return shared;
}
