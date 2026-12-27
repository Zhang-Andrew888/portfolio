import { describe, expect, it } from 'vitest';
import { HERO } from '../../data/site';
import { skywrite } from './skywriting';

const STYLE = { size: 2, radius: 30, step: 0.25 };

describe('skywrite', () => {
  const points = skywrite(HERO.name, STYLE);
  const xs = points.map(([x]) => x);

  it('can write the name on the site', () => {
    expect(points.length).toBeGreaterThan(200);
    points.forEach((point) => point.forEach((v) => expect(Number.isFinite(v)).toBe(true)));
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
