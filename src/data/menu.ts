import type { Interest } from '../content/schemas';

interface Course {
  id: string;
  label: string;
  /** The interests it serves. */
  ids: readonly string[];
}

/** The town restaurant's menu, course by course. */
const COURSES: readonly Course[] = [
  { id: 'kitchen', label: 'From the Kitchen', ids: ['cooking', 'baking'] },
  { id: 'fresh-air', label: 'Fresh Air', ids: ['hiking', 'skiing', 'weightlifting', 'exploring'] },
  { id: 'quiet-table', label: 'Quiet Table', ids: ['reading', 'classical-music', 'photography', 'film'] },
];
/** These live in the town, so the restaurant does not serve them. */
const RESIDENTS = ['cats', 'guinea-pigs'];

export interface MenuCourse {
  id: string;
  label: string;
  dishes: Interest[];
}

/** An Interest nobody has put on the menu yet is still served, so it cannot silently vanish. */
export function serve(interests: readonly Interest[]): MenuCourse[] {
  const listed = [...RESIDENTS, ...COURSES.flatMap((course) => course.ids)];
  return [
    ...COURSES.map(({ id, label, ids }) => ({ id, label, dishes: interests.filter((interest) => ids.includes(interest.id)) })),
    { id: 'more', label: 'Also Serving', dishes: interests.filter((interest) => !listed.includes(interest.id)) },
  ].filter((course) => course.dishes.length > 0);
}
