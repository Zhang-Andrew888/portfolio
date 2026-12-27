export interface Course {
  number: string;
  name: string;
}

export interface Education {
  school: string;
  degree: string;
  major: string;
  minors: string[];
  expectedGraduation: string;
}

export interface Book extends Course {
  id: number;
}

export type Item = number | 'diploma';

export interface Shelf {
  label: string;
  books: Book[];
}

/** Every course goes on exactly one bookcase. Departments other than CS and INFO share the last. */
export function shelve(courses: readonly Course[]): Shelf[] {
  const shelves: Shelf[] = [
    { label: 'CS', books: [] },
    { label: 'INFO', books: [] },
    { label: 'Math & Engineering', books: [] },
  ];
  courses.forEach((course, id) => {
    const department = course.number.split(' ')[0];
    const shelf = department === 'CS' ? 0 : department === 'INFO' ? 1 : 2;
    shelves[shelf].books.push({ ...course, id });
  });
  return shelves;
}
