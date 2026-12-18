import { defineCollection } from 'astro:content';
import { courseSchema, interestSchema } from './content/schemas';
import coursesData from './data/courses.json';
import interestsData from './data/interests.json';

const courses = defineCollection({
  loader: async () => {
    return coursesData.map((course, index) => ({
      id: `${course.number.replace(/\s+/g, '-').toLowerCase()}-${index}`,
      ...course,
    }));
  },
  schema: courseSchema,
});

const interests = defineCollection({
  loader: async () => interestsData,
  schema: interestSchema,
});

export const collections = { courses, interests };
