export interface Place {
  id: string;
  name: string;
  plainLabel: string | null;
}

export const PLACES = [
  {
    id: 'hutch',
    name: 'The Hutch',
    plainLabel: null,
  },
  {
    id: 'about',
    name: 'The Nest',
    plainLabel: 'About',
  },
  {
    id: 'projects',
    name: 'The Hay Loft',
    plainLabel: 'Projects',
  },
  {
    id: 'education-skills',
    name: 'The Food Bowl',
    plainLabel: 'Education & Skills',
  },
  {
    id: 'interests',
    name: 'The Playpen',
    plainLabel: 'Interests',
  },
  {
    id: 'contact',
    name: 'Wheek at Me',
    plainLabel: 'Contact',
  },
] as const satisfies readonly Place[];

export type PlaceId = (typeof PLACES)[number]['id'];

export function getPlace(id: PlaceId) {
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
