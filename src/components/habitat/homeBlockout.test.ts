import { describe, it, expect } from 'vitest';
import { wrapLines } from './HomeBlockout';

// One unit per character keeps the arithmetic obvious.
const width = (line: string) => line.length;

describe('wrapping the entrance sign text', () => {
  it('keeps every word and breaks only between words, within the width', () => {
    const lines = wrapLines('Computer Science at Cornell University', 16, width);
    expect(lines.join(' ')).toBe('Computer Science at Cornell University');
    for (const line of lines) expect(width(line)).toBeLessThanOrEqual(16);
  });

  it('gives a word wider than a line its own line rather than dropping it', () => {
    expect(wrapLines('a Supercalifragilistic b', 6, width)).toEqual(['a', 'Supercalifragilistic', 'b']);
  });

  it('returns no lines for empty text', () => {
    expect(wrapLines('   ', 10, width)).toEqual([]);
  });
});
