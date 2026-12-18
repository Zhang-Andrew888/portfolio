import { describe, it, expect, beforeAll, vi } from 'vitest';
import { renderIndex } from './test/renderIndex';
import { PLACES, getHeadingId, getLabelId } from './data/places';

vi.mock('astro:content', async () => (await import('./test-support/astro-content')).astroContentMock);

let html: string;

beforeAll(async () => {
  html = await renderIndex();
});

describe('index page', () => {
  it('renders h1 with Andrew Zhang', () => {
    expect(html).toMatch(/<h1[^>]*>Andrew Zhang<\/h1>/);
  });

  it('renders page title', () => {
    expect(html).toMatch(/<title>Andrew Zhang - Software Engineer<\/title>/);
  });

  it('renders meta description', () => {
    const metaDescRegex =
      /<meta name="description" content="Portfolio of Andrew Zhang, a Computer Science student at Cornell University: projects, skills, and interests\."/;
    expect(html).toMatch(metaDescRegex);
  });

  it('renders og:title meta tag', () => {
    const ogTitleRegex =
      /<meta property="og:title" content="Andrew Zhang - Software Engineer"/;
    expect(html).toMatch(ogTitleRegex);
  });

  it('renders og:description meta tag', () => {
    const ogDescRegex =
      /<meta property="og:description" content="Portfolio of Andrew Zhang, a Computer Science student at Cornell University: projects, skills, and interests\."/;
    expect(html).toMatch(ogDescRegex);
  });

  it('renders og:type meta tag', () => {
    const ogTypeRegex = /<meta property="og:type" content="website"/;
    expect(html).toMatch(ogTypeRegex);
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

  it('renders sections in documented order with correct ids', () => {
    const expectedIds = [
      'hutch',
      'about',
      'projects',
      'education-skills',
      'interests',
      'contact',
    ];
    const sectionRegex = /<section id="([^"]+)"/g;
    const matches = [...html.matchAll(sectionRegex)];
    const actualIds = matches.map((m) => m[1]);
    expect(actualIds).toEqual(expectedIds);
  });

  it('heading levels are in order: one h1, five h2s, the Experience h3 under The Nest, one h3 per Project under The Hay Loft, the four Skill Group h3s under The Food Bowl and one h3 per Interest in The Playpen', () => {
    const headingRegex = /<h([1-6])[\s>]/g;
    const matches = [...html.matchAll(headingRegex)];
    const levels = matches.map((m) => parseInt(m[1], 10));
    expect(levels).toEqual([1, 2, 3, 2, ...Array(7).fill(3), 2, ...Array(4).fill(3), 2, ...Array(10).fill(3), 2]);
  });

  it('renders Plain Labels directly after Place names with correct ids', () => {
    const labelsToCheck = PLACES.filter((p) => p.plainLabel !== null);
    for (const place of labelsToCheck) {
      if (!place.plainLabel) continue;
      const headingId = getHeadingId(place.id);
      const labelId = getLabelId(place.id);
      const escapedLabel = place.plainLabel.replace(/&/g, '&amp;');
      const pattern = new RegExp(
        `<h2 id="${headingId}">${place.name}</h2>\\s*<p id="${labelId}">${escapedLabel}`,
      );
      expect(html).toMatch(pattern);
    }
  });
});
