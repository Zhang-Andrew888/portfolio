import { describe, it, expect, beforeAll } from 'vitest';
import { experimental_AstroContainer } from 'astro/container';
import Index from './pages/index.astro';
import { PLACES, getHeadingId, getLabelId } from './data/places';

let html: string;

beforeAll(async () => {
  const container = await experimental_AstroContainer.create();
  html = await container.renderToString(Index);
});

describe('index page', () => {
  it('renders h1 and meta tags', () => {
    expect(html).toContain('<h1 id="hutch-h1">Andrew Zhang</h1>');
    expect(html).toMatch(/<title>Andrew Zhang - Software Engineer<\/title>/);
    expect(html).toMatch(/<meta name="description"/);
    expect(html).toMatch(/<meta property="og:title"/);
    expect(html).toMatch(/<meta property="og:type"/);
  });

  it('contains no Habitat theme words in key content', () => {
    const habitatWords = [
      'Hutch',
      'Nest',
      'Hay Loft',
      'Food Bowl',
      'Playpen',
      'Wheek',
    ];
    const h1Match = html.match(/<h1[^>]*>(.*?)<\/h1>/);
    expect(h1Match).not.toBeNull();
    const titleMatch = html.match(/<title>(.*?)<\/title>/);
    const descMatch = html.match(
      /<meta name="description" content="(.*?)"/,
    );
    const ogTitleMatch = html.match(
      /<meta property="og:title" content="(.*?)"/,
    );
    const ogDescMatch = html.match(
      /<meta property="og:description" content="(.*?)"/,
    );

    const contentStrings = [
      h1Match?.[1] || '',
      titleMatch?.[1] || '',
      descMatch?.[1] || '',
      ogTitleMatch?.[1] || '',
      ogDescMatch?.[1] || '',
    ];

    for (const word of habitatWords) {
      for (const content of contentStrings) {
        expect(content).not.toContain(word);
      }
    }
  });

  it('renders sections in documented order with correct ids from PLACES', () => {
    const sortedPlaces = [...PLACES].sort((a, b) => a.order - b.order);
    const expectedIds = sortedPlaces.map((p) => p.id);
    const sectionRegex = /<section id="([^"]+)"/g;
    const matches = [...html.matchAll(sectionRegex)];
    const actualIds = matches.map((m) => m[1]);
    expect(actualIds).toEqual(expectedIds);
  });

  it('heading levels are in order: one h1 followed by five h2s', () => {
    const headingRegex = /<h([1-6])[\s>]/g;
    const matches = [...html.matchAll(headingRegex)];
    const levels = matches.map((m) => parseInt(m[1], 10));
    expect(levels).toEqual([1, 2, 2, 2, 2, 2]);
  });

  it('renders Plain Labels directly after Place names with correct ids', () => {
    const labelsToCheck = PLACES.filter((p) => p.plainLabel !== null);
    for (const place of labelsToCheck) {
      if (!place.plainLabel) continue;
      const headingId = getHeadingId(place.id as never);
      const labelId = getLabelId(place.id as never);
      const escapedLabel = place.plainLabel.replace(/&/g, '&amp;');
      const pattern = new RegExp(
        `<h2 id="${headingId}">${place.name}</h2>\\s*<p id="${labelId}">${escapedLabel}`,
      );
      expect(html).toMatch(pattern);
    }
  });

  it('each section has aria-labelledby pointing to its headings', () => {
    for (const place of PLACES) {
      const headingId = getHeadingId(place.id as never);
      const labelId = getLabelId(place.id as never);
      const expectedLabelledBy =
        place.plainLabel ? `${headingId} ${labelId}` : headingId;

      const pattern = new RegExp(
        `<section id="${place.id}" aria-labelledby="${expectedLabelledBy}">`,
      );
      expect(html).toMatch(pattern);
    }
  });
});
