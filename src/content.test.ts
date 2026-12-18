import { describe, it, expect } from 'vitest';
import { courseSchema, interestSchema } from './content/schemas';
import { getCourseId } from './content.config';
import coursesData from './data/courses.json';
import interestsData from './data/interests.json';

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

    it('course ids are unique with no collisions', () => {
      const ids = coursesData.map((course, index) =>
        getCourseId(course.number, index),
      );
      const uniqueIds = new Set(ids);
      expect(uniqueIds.size).toBe(coursesData.length);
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
});
