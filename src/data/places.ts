export interface Place {
  id: string;
  name: string;
  plainLabel: string | null;
  order: number;
}

export const PLACES = [
  {
    id: 'hutch',
    name: 'The Hutch',
    plainLabel: null,
    order: 1,
  },
  {
    id: 'about',
    name: 'The Nest',
    plainLabel: 'About',
    order: 2,
  },
  {
    id: 'projects',
    name: 'The Hay Loft',
    plainLabel: 'Projects',
    order: 3,
  },
  {
    id: 'education-skills',
    name: 'The Food Bowl',
    plainLabel: 'Education & Skills',
    order: 4,
  },
  {
    id: 'interests',
    name: 'The Playpen',
    plainLabel: 'Interests',
    order: 5,
  },
  {
    id: 'contact',
    name: 'Wheek at Me',
    plainLabel: 'Contact',
    order: 6,
  },
] as const satisfies readonly Place[];

export type PlaceId = (typeof PLACES)[number]['id'];

export function getPlace(id: PlaceId): Place {
  const place = PLACES.find((p) => p.id === id);
  if (!place) {
    throw new Error(`Place with id "${id}" not found`);
  }
  return place;
}

export function getHeadingId(id: PlaceId): string {
  return id === 'hutch' ? 'hutch-h1' : `${id}-heading`;
}

export function getLabelId(id: PlaceId): string {
  return `${id}-label`;
}

export function getAriaLabelledBy(id: PlaceId): string {
  const place = getPlace(id);
  const headingId = getHeadingId(id);
  if (place.plainLabel) {
    return `${headingId} ${getLabelId(id)}`;
  }
  return headingId;
}
