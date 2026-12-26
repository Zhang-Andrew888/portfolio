export const SECTIONS = [
  { id: 'home', name: 'Home', plainLabel: null, headingId: 'home-heading' },
  { id: 'projects', name: 'The Hay Loft', plainLabel: 'Projects', headingId: 'projects-heading' },
  { id: 'interests', name: 'The Playpen', plainLabel: 'Interests', headingId: 'interests-heading' },
  { id: 'contact', name: 'Wheek at Me', plainLabel: 'Contact', headingId: 'contact-heading' },
] as const;

export type SectionId = (typeof SECTIONS)[number]['id'];

export function getSection(id: SectionId): (typeof SECTIONS)[number] {
  const section = SECTIONS.find((candidate) => candidate.id === id);
  if (!section) throw new Error(`Unknown Section id: ${String(id)}`);
  return section;
}

export function getNavLabel(id: SectionId): string {
  const section = getSection(id);
  return section.plainLabel ?? section.name;
}
