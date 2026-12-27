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

export interface AboutMe {
  subtitle: string;
  text: string;
  /** The built photo's address, if there is one. */
  photo?: string;
}

export interface Book extends Course {
  id: number;
}

export interface Shelf {
  label: string;
  books: Book[];
}

/** Every course goes on exactly one bookcase. Departments without a place of their own share the last. */
export function shelve(courses: readonly Course[]): Shelf[] {
  const shelves: Shelf[] = [
    { label: 'Computer Science', books: [] },
    { label: 'Pixels & Proofs', books: [] },
    { label: 'Liberal Studies', books: [] },
  ];
  courses.forEach((course, id) => {
    const department = course.number.split(' ')[0];
    const shelf = department === 'CS' ? 0 : ['INFO', 'MATH', 'ENGRI'].includes(department) ? 1 : 2;
    shelves[shelf].books.push({ ...course, id });
  });
  return shelves;
}
