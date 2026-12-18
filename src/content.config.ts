import { defineCollection } from 'astro:content';
import { courseSchema, interestSchema, piggieSchema, projectSchema } from './content/schemas';
import coursesData from './data/courses.json';
import herdData from './data/herd.json';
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

// Registered so a malformed coat fails the build; the Herd's scene reads herd.json directly.
const herd = defineCollection({
  loader: async () => herdData,
  schema: piggieSchema,
});

export const collections = { courses, interests, projects, herd };
