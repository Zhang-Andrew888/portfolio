import { describe, it, expect, beforeAll } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';


let html: string;

beforeAll(() => {
  try {
    html = readFileSync(join(process.cwd(), 'dist', 'index.html'), 'utf-8');
  } catch {
    throw new Error(
      'Build output not found. Run `npm run build` before running tests.'
    );
  }
});

describe('index page', () => {
  it('renders h1 with Andrew Zhang', () => {
    expect(html).toContain('<h1>Andrew Zhang</h1>');
  });

  it('renders page title', () => {
    expect(html).toContain('<title>Andrew Zhang - Software Engineer</title>');
  });

  it('renders meta description', () => {
    expect(html).toContain(
      'Portfolio of Andrew Zhang, a Computer Science student at Cornell University: projects, skills, and interests.'
    );
  });

  it('renders og:title meta tag', () => {
    expect(html).toContain('property="og:title"');
    expect(html).toContain('Andrew Zhang - Software Engineer');
  });

  it('renders og:description meta tag', () => {
    expect(html).toContain('property="og:description"');
    expect(html).toContain(
      'Portfolio of Andrew Zhang, a Computer Science student at Cornell University: projects, skills, and interests.'
    );
  });

  it('contains no Habitat theme words', () => {
    const habitatWords = [
      'Hutch',
      'Nest',
      'Hay Loft',
      'Food Bowl',
      'Playpen',
      'Wheek',
    ];
    for (const word of habitatWords) {
      expect(html).not.toContain(word);
    }
  });
});
