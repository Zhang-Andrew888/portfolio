import { describe, expect, it } from 'vitest';
import { HERO, TOWN_THANKS } from '../../data/site';
import { skywrite, wrap } from './skywriting';

const STYLE = { size: 2, radius: 30, step: 0.25 };

describe('skywrite', () => {
  const points = skywrite(HERO.name, STYLE);
  const xs = points.map(([x]) => x);

  it.each([HERO.name, TOWN_THANKS])('can write "%s"', (words) => {
    const written = skywrite(words, STYLE);
    expect(written.length).toBeGreaterThan(150);
    written.forEach((point) => point.forEach((v) => expect(Number.isFinite(v)).toBe(true)));
  });

  it('is centred', () => {
    expect(Math.max(...xs) + Math.min(...xs)).toBeCloseTo(0);
  });

  it('arches, with both ends lower than the middle', () => {
    const lowest = (from: number, to: number) => Math.min(...points.filter(([x]) => x >= from && x <= to).map(([, y]) => y));
    const end = Math.max(...xs);
    expect(lowest(-end, -end + 2)).toBeLessThan(lowest(-3, 3) - 2);
    expect(lowest(end - 2, end)).toBeLessThan(lowest(-3, 3) - 2);
  });

  it('leaves no holes in a stroke', () => {
    const stem = skywrite('h', STYLE).slice(0, 14);
    stem.slice(1).forEach(([x, y], i) => expect(Math.hypot(x - stem[i][0], y - stem[i][1])).toBeLessThan(0.3));
  });

  it('refuses a letter it has no strokes for', () => {
    expect(() => skywrite('Q', STYLE)).toThrow('"Q"');
  });
});

describe('wrap', () => {
  it('fills each line without passing the width', () => {
    expect(wrap(TOWN_THANKS, 29)).toEqual(['Thanks for spending some time', 'in my little town']);
    expect(wrap(TOWN_THANKS, 13)).toEqual(['Thanks for', 'spending some', 'time in my', 'little town']);
  });

  it('keeps a word that is longer than a line', () => {
    expect(wrap('spending time', 4)).toEqual(['spending', 'time']);
  });
});
