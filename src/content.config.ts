import { defineCollection } from 'astro:content';
import { courseSchema, interestSchema, projectSchema } from './content/schemas';
import coursesData from './data/courses.json';
import interestsData from './data/interests.json';
import projectsData from './data/projects.json';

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

const projects = defineCollection({
  loader: async () => projectsData,
  schema: projectSchema,
});

export const collections = { courses, interests, projects };
