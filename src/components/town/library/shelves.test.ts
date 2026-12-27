import { describe, expect, it } from 'vitest';
import courses from '../../../data/courses.json';
import { shelve } from './shelves';

describe('shelve', () => {
  it('puts every course on exactly one bookcase', () => {
    const books = shelve(courses).flatMap((shelf) => shelf.books);
    expect(books.map((book) => book.id).sort((a, b) => a - b)).toEqual(courses.map((_, i) => i));
  });

  it('groups by department', () => {
    const shelves = shelve(['CS 1000', 'INFO 1000', 'MATH 1000', 'ENGRI 1000', 'GERST 1000', 'CLASS 1000'].map((number) => ({ number, name: number })));
    expect(shelves.map((shelf) => shelf.books.map((book) => book.number))).toEqual([
      ['CS 1000'],
      ['INFO 1000', 'MATH 1000', 'ENGRI 1000'],
      ['GERST 1000', 'CLASS 1000'],
    ]);
  });
});
