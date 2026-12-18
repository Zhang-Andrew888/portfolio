import { projectSchema } from '../content/schemas';
import projectsData from '../data/projects.json';

// The content layer store is not populated under Vitest, so serve the Projects
// collection the way its loader does: the validated entries of projects.json.
// Entries come back out of order so tests prove HayLoft sorts them.
export const astroContentMock = {
  getCollection: async () =>
    [...projectsData]
      .reverse()
      .map((entry) => ({ id: entry.id, data: projectSchema.parse(entry) })),
};
