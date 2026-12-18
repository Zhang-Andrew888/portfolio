import { defineCollection, z } from 'astro:content';
import { courseSchema, interestSchema } from './content/schemas';

const courses = defineCollection({
  loader: async () => {
    const data = await import('./data/courses.json');
    return (data.default as unknown[]).map((course: unknown) => {
      const parsed = courseSchema.parse(course);
      return {
        id: parsed.number.replace(/\s+/g, '-').toLowerCase(),
        data: parsed,
      };
    });
  },
  schema: z.object({}).passthrough(),
});

const interests = defineCollection({
  loader: async () => {
    const data = await import('./data/interests.json');
    return (data.default as unknown[]).map((interest: unknown) => {
      const parsed = interestSchema.parse(interest);
      return {
        id: parsed.id,
        data: parsed,
      };
    });
  },
  schema: z.object({}).passthrough(),
});

export const collections = { courses, interests };
