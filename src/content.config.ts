import { defineCollection } from 'astro:content';
import { courseSchema, interestSchema } from './content/schemas';
import coursesData from './data/courses.json';
import interestsData from './data/interests.json';

export function getCourseId(courseNumber: string, index: number): string {
  return `${courseNumber.replace(/\s+/g, '-').toLowerCase()}-${index}`;
}

const courses = defineCollection({
  loader: async () => {
    return coursesData.map((course, index) => ({
      id: getCourseId(course.number, index),
      ...course,
    }));
  },
  schema: courseSchema,
});

const interests = defineCollection({
  loader: async () => {
    return interestsData.map((interest) => ({
      ...interest,
    }));
  },
  schema: interestSchema,
});

export const collections = { courses, interests };
