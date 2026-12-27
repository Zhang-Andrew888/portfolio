import { describe, it, expect, beforeAll } from 'vitest';
import { experimental_AstroContainer } from 'astro/container';
import Playpen from './Playpen.astro';

// Menu order: From the Kitchen, Fresh Air, Quiet Table, Chef's Specials.
const EXPECTED_NAMES = [
  'Cooking',
  'Baking',
  'Hiking',
  'Weightlifting',
  'Exploring',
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

  it('gives every Interest one hidden icon and one paragraph', () => {
    expect(cards).toHaveLength(10);
    for (const card of cards) {
      expect(card.match(/<svg[^>]*aria-hidden="true"/g)).toHaveLength(1);
      expect(card.match(/<svg/g)).toHaveLength(1);
      expect(card.match(/<p[\s>]/g)).toHaveLength(1);
      expect(card).not.toMatch(/<img/);
    }
  });

  it('shows each icon as a distinct drawing', () => {
    const drawings = cards.map((card) => card.match(/<svg[\s\S]*?<\/svg>/)?.[0]);
    expect(new Set(drawings).size).toBe(10);
  });

  it('links Cooking and Photography to their Instagram accounts, and nothing else', () => {
    const links = cards.map((card) => card.match(/<a [^>]*href="([^"]+)"/)?.[1]);
    expect(links.filter(Boolean)).toHaveLength(2);
    expect(links[EXPECTED_NAMES.indexOf('Cooking')]).toBe('https://www.instagram.com/hungryguineapig888/');
    expect(links[EXPECTED_NAMES.indexOf('Photography')]).toBe('https://www.instagram.com/photogenicguineapig888/');
  });
});
