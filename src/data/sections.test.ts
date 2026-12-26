import { describe, it, expect } from 'vitest';
import { SECTIONS, getNavLabel, getSection, type SectionId } from './sections';

describe('the Section list', () => {
  it('lists the four cage Sections in page order', () => {
    expect(SECTIONS.map((section) => section.id)).toEqual(['home', 'projects', 'interests', 'contact']);
  });

  it('gives every Section a heading id that matches its id', () => {
    for (const section of SECTIONS) {
      expect(section.headingId).toBe(`${section.id}-heading`);
    }
  });

  it('puts a Plain Label under every Place except Home', () => {
    expect(getSection('home').plainLabel).toBeNull();
    expect(getSection('projects')).toMatchObject({ name: 'The Hay Loft', plainLabel: 'Projects' });
    expect(getSection('interests')).toMatchObject({ name: 'The Playpen', plainLabel: 'Interests' });
    expect(getSection('contact')).toMatchObject({ name: 'Wheek at Me', plainLabel: 'Contact' });
  });
});

describe('getSection', () => {
  it('throws on an unknown id', () => {
    expect(() => getSection('hutch' as SectionId)).toThrow(/hutch/);
  });
});

describe('getNavLabel', () => {
  it('gives Home, Projects, Interests and Contact', () => {
    expect(SECTIONS.map((section) => getNavLabel(section.id))).toEqual([
      'Home',
      'Projects',
      'Interests',
      'Contact',
    ]);
  });

  it('throws on an unknown id', () => {
    expect(() => getNavLabel('about' as SectionId)).toThrow();
  });
});
