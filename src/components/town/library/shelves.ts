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

const OTHERS = 'Liberal Studies';
const BOOKCASES = ['Computer Science', 'Pixels & Proofs', OTHERS];
/** Where each department's courses go. */
const BOOKCASE_OF: Record<string, string> = {
  CS: 'Computer Science',
  INFO: 'Pixels & Proofs',
  MATH: 'Pixels & Proofs',
  ENGRI: 'Pixels & Proofs',
};

/** Every course goes on exactly one bookcase. Departments without a place of their own share the last. */
export function shelve(courses: readonly Course[]): Shelf[] {
  const books = courses.map((course, id) => ({ ...course, id }));
  const bookcaseOf = ({ number }: Course) => BOOKCASE_OF[number.split(' ')[0]] ?? OTHERS;
  return BOOKCASES.map((label) => ({ label, books: books.filter((book) => bookcaseOf(book) === label) }));
}
