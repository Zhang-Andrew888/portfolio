import { describe, it, expect } from 'vitest';
import { contactSchema, courseSchema, herdSchema, interestSchema, piggieSchema, projectSchema } from './content/schemas';
import contactData from './data/contact.json';
import coursesData from './data/courses.json';
import herdData from './data/herd.json';
import interestsData from './data/interests.json';
import projectsData from './data/projects.json';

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

    it('rejects photo excerpt with empty alt', () => {
      expect(() =>
        interestSchema.parse({
          id: 'test',
          name: 'Test',
          excerpt: { kind: 'photo', src: 'img.jpg', alt: '' },
        }),
      ).toThrow();
    });

    it('interests collection has exactly the ten from CONTEXT.md in file order', () => {
      const expectedEntries = [
        { id: 'reading', name: 'Reading' },
        { id: 'cooking', name: 'Cooking' },
        { id: 'baking', name: 'Baking' },
        { id: 'hiking', name: 'Hiking' },
        { id: 'weightlifting', name: 'Weightlifting' },
        { id: 'classical-music', name: 'Classical Music' },
        { id: 'side-quests', name: 'Side Questing & Exploring' },
        { id: 'photography', name: 'Photography' },
        { id: 'cats', name: 'Cats' },
        { id: 'guinea-pigs', name: 'Guinea Pigs' },
      ];

      const actualEntries = interestsData.map((i) => ({
        id: i.id,
        name: i.name,
      }));
      expect(actualEntries).toEqual(expectedEntries);
    });
  });

  describe('project schema', () => {
    const valid = {
      id: 'test-project',
      name: 'Test',
      oneLiner: 'A test Project.',
      contribution: 'Built the test.',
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

    it('rejects an empty Contribution', () => {
      expect(() => projectSchema.parse({ ...valid, contribution: '' })).toThrow();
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

describe('herd', () => {
  const piggie = herdData[0];

  it('has exactly two Piggies, each valid', () => {
    expect(herdData).toHaveLength(2);
    expect(() => herdSchema.parse(herdData)).not.toThrow();
    for (const entry of herdData) {
      expect(entry.name).toMatch(/^Placeholder: /);
    }
  });

  it('rejects a Herd of one or three Piggies', () => {
    expect(herdSchema.safeParse([piggie]).success).toBe(false);
    expect(herdSchema.safeParse([...herdData, { ...piggie, id: 'piggie-3' }]).success).toBe(false);
  });

  it('rejects two Piggies with the same id', () => {
    expect(herdSchema.safeParse([piggie, { ...herdData[1], id: piggie.id }]).success).toBe(false);
  });

  it.each([
    ['a base color that is not hex', { base: 'cream' }],
    ['a short hex base color', { base: '#fff' }],
    ['an ear color that is missing', { ear: undefined }],
    ['an eye color that is not hex', { eye: 'black' }],
    ['a patch with an unknown placement', { patches: [{ color: '#c8742f', placement: 'tail' }] }],
    ['a patch with a bad color', { patches: [{ color: 'orange', placement: 'back' }] }],
    [
      'two patches in the same placement',
      {
        patches: [
          { color: '#c8742f', placement: 'back' },
          { color: '#d98f4a', placement: 'back' },
        ],
      },
    ],
    ['an unknown coat key', { fluffiness: 3 }],
  ])('rejects a coat with %s', (_label, change) => {
    const result = piggieSchema.safeParse({ ...piggie, coat: { ...piggie.coat, ...change } });
    expect(result.success).toBe(false);
  });

  it('rejects a Piggie with an unknown key or an empty name', () => {
    expect(piggieSchema.safeParse({ ...piggie, age: 2 }).success).toBe(false);
    expect(piggieSchema.safeParse({ ...piggie, name: '' }).success).toBe(false);
  });

  it('allows a plain coat with no patches', () => {
    expect(piggieSchema.safeParse({ ...piggie, coat: { ...piggie.coat, patches: [] } }).success).toBe(true);
  });
});
