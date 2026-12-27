import { describe, it, expect, beforeAll } from 'vitest';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { experimental_AstroContainer } from 'astro/container';
import Playpen from './Playpen.astro';
import interestsData from '../../data/interests.json';
import { interestSchema } from '../../content/schemas';

// Menu order: From the Kitchen, Fresh Air, Quiet Table, Chef's Specials.
const EXPECTED_NAMES = [
  'Cooking',
  'Baking',
  'Hiking',
  'Weightlifting',
  'Side Questing & Exploring',
  'Reading',
  'Classical Music',
  'Photography',
  'Cats',
  'Guinea Pigs',
];

let html: string;
let cards: string[];

beforeAll(async () => {
  const container = await experimental_AstroContainer.create();
  html = await container.renderToString(Playpen);
  cards = html.split('<li').slice(1).map((card) => card.split('</li>')[0]);
});

describe('The Playpen', () => {
  it('shows its Place name with the Plain Label directly beneath', () => {
    expect(html).toMatch(/<h2 id="interests-heading">The Playpen<\/h2>\s*<p id="interests-label">Interests<\/p>/);
  });

  it('puts its id and heading group from the Section list, with one slot right after the heading group', () => {
    const plain = html.replace(/ data-astro-cid-\w+/g, '');
    expect(plain).toMatch(/<section id="interests" class="scene" aria-labelledby="interests-heading interests-label">/);
    expect(plain).toMatch(/<\/hgroup>\s*<div[^>]*data-prop-slot="interests"[^>]*><\/div>/);
    expect(plain.match(/data-prop-slot=/g)).toHaveLength(1);
  });

  it('shows exactly the ten Interests in order, each named by an h3', () => {
    const names = [...html.matchAll(/<h3[^>]*>([^<]*)<\/h3>/g)].map((m) => m[1].replace(/&amp;/g, '&'));
    expect(names).toEqual(EXPECTED_NAMES);
  });

  it('gives every Interest one hidden icon and one Excerpt', () => {
    expect(cards).toHaveLength(10);
    for (const card of cards) {
      expect(card.match(/<svg[^>]*aria-hidden="true"/g)).toHaveLength(1);
      expect(card.match(/<svg/g)).toHaveLength(1);
      const paragraphs = card.match(/<p[\s>]/g) ?? [];
      const photos = card.match(/<img[\s>]/g) ?? [];
      expect(paragraphs.length + photos.length).toBe(1);
    }
  });

  it('shows each icon as a distinct drawing', () => {
    const drawings = cards.map((card) => card.match(/<svg[\s\S]*?<\/svg>/)?.[0]);
    expect(new Set(drawings).size).toBe(10);
  });

  it('renders text Excerpts as a short paragraph', () => {
    const reading = cards[EXPECTED_NAMES.indexOf('Reading')];
    expect(reading).toMatch(/<p[^>]*>I like a book that changes how I see something/);
    expect(reading).not.toMatch(/<img/);
  });

  it('renders the Photography Excerpt as a photo with its alt text', () => {
    const photography = cards[EXPECTED_NAMES.indexOf('Photography')];
    expect(photography).toMatch(/<img[^>]*alt="Lookout over San Juan, photographed by Andrew"/);
    expect(photography).toMatch(/<img[^>]*src="[^"]+"/);
    expect(photography).not.toMatch(/<p[\s>]/);
  });
});

describe('Interest photos', () => {
  it('point at image files that exist, so a card never loses its photo', () => {
    for (const { excerpt } of interestSchema.array().parse(interestsData)) {
      if (excerpt.kind !== 'photo') continue;
      expect(existsSync(join(__dirname, '../../..', excerpt.src))).toBe(true);
    }
  });

  it('are rejected by the schema unless they live in src/assets/interests', () => {
    const photo = (src: string) => ({
      id: 'x',
      name: 'X',
      excerpt: { kind: 'photo', src, alt: 'A photo' },
    });
    expect(() => interestSchema.parse(photo('/src/assets/interests/a.jpg'))).not.toThrow();
    expect(() => interestSchema.parse(photo('https://example.com/a.jpg'))).toThrow();
    expect(() => interestSchema.parse(photo('/src/assets/interests/../../a.jpg'))).toThrow();
  });
});
