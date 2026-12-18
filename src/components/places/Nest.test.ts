import { describe, it, expect, beforeAll } from 'vitest';
import { experimental_AstroContainer } from 'astro/container';
import Nest from './Nest.astro';
import aboutData from '../../data/about.json';
import { aboutSchema } from '../../content/schemas';

let html: string;
let container: Awaited<ReturnType<typeof experimental_AstroContainer.create>>;

beforeAll(async () => {
  container = await experimental_AstroContainer.create();
  html = await container.renderToString(Nest);
});

const text = (markup: string) =>
  markup
    .replace(/<[^>]+>/g, ' ')
    .replace(/&#39;|&#x27;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ');

describe('The Nest', () => {
  it('shows the Place name with the Plain Label "About" directly beneath', () => {
    expect(html).toMatch(/<h2 id="about-heading">The Nest<\/h2>\s*<p id="about-label">About<\/p>/);
  });

  it('shows the subtitle and both paragraphs', () => {
    const visible = text(html);
    expect(visible).toContain('Computer Science at Cornell University');
    for (const paragraph of aboutData.paragraphs) {
      expect(visible).toContain(paragraph);
    }
  });

  it('shows the portrait with its alt text', () => {
    expect(html).toMatch(/<img[^>]*alt="Andrew Zhang"/);
  });

  it('lists both Experience entries under an h3 heading', () => {
    expect(html).toMatch(/<h3[^>]*>Experience<\/h3>/);
    const visible = text(html);
    expect(visible).toContain('Developer');
    expect(visible).toContain('Hack4Impact Cornell');
    expect(visible).toContain('2025 - Present');
    expect(visible).toContain('Researcher');
    expect(visible).toContain('University of Nevada, Reno');
    expect(visible).toContain('May 2023 - December 2023');
    for (const entry of aboutData.experience) {
      expect(visible).toContain(entry.description);
    }
    expect(html.match(/<li[\s>]/g)).toHaveLength(2);
  });

  it('still shows all the text when the portrait file is missing', async () => {
    const missing = await container.renderToString(Nest, {
      props: { about: { ...aboutData, photo: { file: 'missing.png', alt: 'Andrew Zhang' } } },
    });
    expect(missing).not.toContain('<img');
    const visible = text(missing);
    for (const paragraph of aboutData.paragraphs) {
      expect(visible).toContain(paragraph);
    }
    expect(visible).toContain('Researcher');
  });
});

describe('about content schema', () => {
  it('validates about.json', () => {
    expect(() => aboutSchema.parse(aboutData)).not.toThrow();
  });

  it('rejects a portrait with empty alt text', () => {
    expect(() =>
      aboutSchema.parse({ ...aboutData, photo: { file: 'profile_pic.png', alt: '' } }),
    ).toThrow();
  });

  it('rejects unknown keys', () => {
    expect(() => aboutSchema.parse({ ...aboutData, extra: 'key' })).toThrow();
  });
});
