import { describe, it, expect } from 'vitest';
import { courseSchema, interestSchema } from './content/schemas';
import coursesData from './data/courses.json';
import interestsData from './data/interests.json';

describe('data schemas', () => {
  describe('course schema', () => {
    it('validates all courses in courses.json', () => {
      for (const course of coursesData) {
        expect(() => courseSchema.parse(course)).not.toThrow();
      }
    });

    it('rejects malformed course numbers', () => {
      expect(() =>
        courseSchema.parse({ number: 'invalid', name: 'Test' }),
      ).toThrow();
      expect(() =>
        courseSchema.parse({ number: 'CS5470', name: 'Test' }),
      ).toThrow(); // no space
      expect(() =>
        courseSchema.parse({ number: 'C 5470', name: 'Test' }),
      ).toThrow(); // too short
      expect(() =>
        courseSchema.parse({ number: 'ABCDEF 5470', name: 'Test' }),
      ).toThrow(); // too long
    });

    it('rejects invalid course entries', () => {
      expect(() =>
        courseSchema.parse({ number: 'CS 5470', name: '' }),
      ).toThrow();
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

    it('rejects invalid interest excerpts', () => {
      expect(() =>
        interestSchema.parse({
          id: 'test',
          name: 'Test',
          excerpt: { kind: 'photo', src: 'img.jpg', alt: '' },
        }),
      ).toThrow();
      expect(() =>
        interestSchema.parse({
          id: 'test',
          name: 'Test',
          excerpt: { kind: 'text', text: '' },
        }),
      ).toThrow();
      expect(() =>
        interestSchema.parse({
          id: 'test',
          name: 'Test',
          excerpt: { kind: 'unknown', data: 'x' } as never,
        }),
      ).toThrow();
    });

    it('interests collection has exactly ten interests matching CONTEXT.md', () => {
      expect(interestsData).toHaveLength(10);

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

      const actualEntries = interestsData
        .map((i) => ({ id: i.id, name: i.name }))
        .sort((a, b) => a.id.localeCompare(b.id));
      const expectedSorted = [...expectedEntries].sort((a, b) =>
        a.id.localeCompare(b.id),
      );
      expect(actualEntries).toEqual(expectedSorted);
    });
  });
});
