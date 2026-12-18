import { describe, it, expect, beforeAll } from 'vitest';
import { renderIndex } from './test/renderIndex';
import { PLACES } from './data/places';

let html: string;

beforeAll(async () => {
  html = await renderIndex();
});

describe('the page before the Herd island has run', () => {
  it('contains every Section, with its Place name and Plain Label where it has them', () => {
    for (const place of PLACES) {
      expect(html).toContain(`<section id="${place.id}"`);
      if (place.plainLabel === null) continue;
      expect(html).toContain(`>${place.name}</h2>`);
      expect(html).toContain(`>${place.plainLabel.replace('&', '&amp;')}</p>`);
    }
  });

  it('draws no Herd canvas in the static HTML', () => {
    expect(html).not.toMatch(/<canvas\b/);
    expect(html).not.toContain('herd-layer');
  });

  it('loads the Herd as a single island that waits until the browser is idle', () => {
    const islands = [...html.matchAll(/<astro-island\b[^>]*>/g)].map((m) => m[0]);
    expect(islands).toHaveLength(1);
    expect(islands[0]).toContain('client="idle"');
    expect(islands[0]).toContain('HerdLayer');
  });
});
