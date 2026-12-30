import { describe, it, expect } from 'vitest';
import { contactSchema, courseSchema, interestSchema, projectSchema, roleSchema } from './content/schemas';
import contactData from './data/contact.json';
import coursesData from './data/courses.json';
import interestsData from './data/interests.json';
import projectsData from './data/projects.json';
import rolesData from './data/roles.json';

describe('content schemas', () => {
  describe('course schema', () => {
    it('validates all courses in courses.json', () => {
      for (const course of coursesData) {
        expect(() => courseSchema.parse(course)).not.toThrow();
      }
    });

    it('rejects malformed course number', () => {
      expect(() =>
        courseSchema.parse({ number: 'CS5470', name: 'Test' }),
      ).toThrow();
    });

    it('rejects unknown keys', () => {
      expect(() =>
        courseSchema.parse({
          number: 'CS 5470',
          name: 'Test',
          extra: 'key',
        }),
      ).toThrow();
    });
  });

  describe('interest schema', () => {
    it('validates all interests in interests.json', () => {
      for (const interest of interestsData) {
        expect(() => interestSchema.parse(interest)).not.toThrow();
      }
    });

    it('rejects a link that is not https', () => {
      const linked = (href: string) => ({ id: 'test', name: 'Test', text: 'A test.', link: { label: 'Site', accessibleName: 'Test site', href } });
      expect(() => interestSchema.parse(linked('https://example.com/'))).not.toThrow();
      expect(() => interestSchema.parse(linked('javascript:alert(1)'))).toThrow();
    });

    it('interests collection has exactly the twelve Interests in file order', () => {
      const expectedEntries = [
        { id: 'reading', name: 'Reading' },
        { id: 'cooking', name: 'Cooking' },
        { id: 'baking', name: 'Baking' },
        { id: 'hiking', name: 'Hiking' },
        { id: 'skiing', name: 'Skiing' },
        { id: 'weightlifting', name: 'Weightlifting' },
        { id: 'classical-music', name: 'Classical Music' },
        { id: 'exploring', name: 'Exploring' },
        { id: 'photography', name: 'Photography' },
        { id: 'cats', name: 'Cats' },
        { id: 'guinea-pigs', name: 'Guinea Pigs' },
        { id: 'film', name: 'Film' },
      ];

      const actualEntries = interestsData.map((i) => ({
        id: i.id,
        name: i.name,
      }));
      expect(actualEntries).toEqual(expectedEntries);
    });
  });

  describe('role schema', () => {
    it('has exactly the five roles in order', () => {
      expect(rolesData.map((role) => roleSchema.parse(role)).map(({ role, organization }) => [role, organization])).toEqual([
        ['Developer', 'Hack4Impact Cornell'],
        ['Technical Lead, Mavuno', 'Hack4Impact Cornell'],
        ['External Relations Chair', 'Hack4Impact Cornell'],
        ['Teaching Assistant', 'Cornell Bowers'],
        ['Student Researcher', 'University of Nevada, Reno'],
      ]);
      expect(new Set(rolesData.map(({ id }) => id)).size).toBe(5);
    });

    it('rejects unknown keys', () => {
      expect(() => roleSchema.parse({ ...rolesData[0], extra: 'key' })).toThrow();
    });

    it('has no draft text left', () => {
      expect(JSON.stringify(rolesData)).not.toContain('DRAFT');
    });
  });

  describe('project schema', () => {
    const valid = {
      id: 'test-project',
      name: 'Test',
      description: 'A test Project.',
      techStack: ['React'],
      contextBadge: 'Solo',
      headline: false,
      order: 1,
    };

    it('validates all projects in projects.json', () => {
      for (const project of projectsData) {
        expect(() => projectSchema.parse(project)).not.toThrow();
      }
    });

    it('has exactly the seven Featured Projects in order', () => {
      const sorted = [...projectsData].sort((a, b) => a.order - b.order);
      expect(sorted.map((p) => p.name)).toEqual([
        'Ember',
        'Burger.AI',
        'Waldo Guidewire Policy',
        'Mavuno',
        "Anabel's Grocery",
        'AnyCard',
        'Menuvo',
      ]);
    });

    it('has exactly three Headline Projects', () => {
      expect(projectsData.filter((p) => p.headline).map((p) => p.name)).toEqual([
        'Ember',
        'Burger.AI',
        'Waldo Guidewire Policy',
      ]);
    });

    it('has Mavuno as the only Project without a Source Link', () => {
      const without = projectsData.filter((p) => !('sourceUrl' in p));
      expect(without.map((p) => p.name)).toEqual(['Mavuno']);
    });

    it('accepts an optional image with alt text', () => {
      expect(() =>
        projectSchema.parse({ ...valid, image: { src: '/a.png', alt: 'A screenshot' } }),
      ).not.toThrow();
    });

    it('rejects an image with empty alt', () => {
      expect(() =>
        projectSchema.parse({ ...valid, image: { src: '/a.png', alt: '' } }),
      ).toThrow();
    });

    it('rejects unknown keys', () => {
      expect(() => projectSchema.parse({ ...valid, extra: 'key' })).toThrow();
    });

    it('rejects a bad Context Badge', () => {
      expect(() =>
        projectSchema.parse({ ...valid, contextBadge: 'Internship' }),
      ).toThrow();
    });

    it('rejects an empty tech stack', () => {
      expect(() => projectSchema.parse({ ...valid, techStack: [] })).toThrow();
    });

    it('rejects a Source Link that is not an https GitHub URL', () => {
      expect(() =>
        projectSchema.parse({ ...valid, sourceUrl: 'http://github.com/a/b' }),
      ).toThrow();
      expect(() =>
        projectSchema.parse({ ...valid, sourceUrl: 'https://example.com/a/b' }),
      ).toThrow();
    });
  });
});

describe('contact schema', () => {
  it('validates contact.json', () => {
    expect(() => contactSchema.parse(contactData)).not.toThrow();
  });

  it('has no resume field', () => {
    expect(contactData).not.toHaveProperty('resume');
  });

  it('rejects a resume field', () => {
    expect(() =>
      contactSchema.parse({
        ...contactData,
        resume: {
          label: 'Download Resume',
          href: '/resume.pdf',
          isStandIn: true,
          standInNote: 'Placeholder resume',
        },
      }),
    ).toThrow();
  });

  it('rejects unknown keys', () => {
    expect(() => contactSchema.parse({ ...contactData, extra: true })).toThrow();
  });
});
