import { describe, it, expect, beforeAll } from 'vitest';
import { readFileSync } from 'node:fs';
import { experimental_AstroContainer } from 'astro/container';
import Hutch from './Hutch.astro';
import Index from '../../pages/index.astro';

let html: string;
let pageHtml: string;

beforeAll(async () => {
  const container = await experimental_AstroContainer.create();
  html = await container.renderToString(Hutch);
  pageHtml = await container.renderToString(Index);
});

function link(text: string): string | undefined {
  const match = [...html.matchAll(/<a\b([^>]*)>\s*([^<]*?)\s*<\/a>/g)].find(
    (m) => m[2] === text,
  );
  return match?.[1].match(/href="([^"]*)"/)?.[1];
}

describe('The Hutch', () => {
  it('shows the Place name', () => {
    expect(html).toMatch(/<p[^>]*>The Hutch<\/p>/);
  });

  it('shows Andrew Zhang as the only h1 on the page', () => {
    expect(html).toMatch(/<h1[^>]*>Andrew Zhang<\/h1>/);
    expect(pageHtml.match(/<h1[\s>]/g)).toHaveLength(1);
  });

  it('shows the one-line intro after the name', () => {
    const intro =
      'Computer Science at Cornell University, building systems, full-stack apps and machine learning models.';
    expect(html).toContain(intro);
    expect(html.indexOf('Andrew Zhang')).toBeLessThan(html.indexOf(intro));
  });

  it('links "See my Projects" to the Projects Section', () => {
    expect(link('See my Projects')).toBe('#projects');
    expect(pageHtml).toMatch(/<section id="projects"/);
  });

  it('links "Resume" to the Resume PDF', () => {
    expect(link('Resume')).toBe('/resume.pdf');
  });

  it('puts both calls to action in the document as real links', () => {
    const labels = [...html.matchAll(/<a\b[^>]*>\s*([^<]*?)\s*<\/a>/g)].map((m) => m[1]);
    expect(labels).toEqual(['See my Projects', 'Resume']);
  });

  it('renders the background image as decorative', () => {
    const images = [...html.matchAll(/<img\b[^>]*>/g)].map((m) => m[0]);
    expect(images).toHaveLength(1);
    expect(images[0]).toMatch(/\salt(=""|\s|>)/);
    expect(images[0]).toMatch(/\sdata-decorative/);
  });

  it('marks the scrim as decorative so Plain Mode can hide it with the image', () => {
    const scrim = html.match(/<div\b[^>]*hutch-scrim[^>]*>/)?.[0] ?? '';
    expect(scrim).toMatch(/aria-hidden="true"/);
    expect(scrim).toMatch(/data-decorative/);
  });

  it('keeps the heading label pointing at the h1', () => {
    expect(html).toMatch(/<section id="hutch"[^>]*aria-labelledby="hutch-h1"/);
  });

  it('keeps the whole text column on the solid scrim before the fade starts', () => {
    const source = readFileSync(new URL('./Hutch.astro', import.meta.url), 'utf8');
    const gradient = source.match(/linear-gradient\(([\s\S]*?)\);/)?.[1] ?? '';
    const stops = gradient.replace(/\s+/g, ' ');
    const solidEnd = stops.match(/var\(--color-scrim\) (calc\([^,]*\)),/)?.[1] ?? '';
    // The solid stop covers inline padding + content width + a gutter.
    expect(solidEnd).toContain('var(--space-7)');
    expect(solidEnd).toContain('var(--hutch-content-width)');
    expect(solidEnd).toContain('var(--space-6)');
    // The fade only starts after that stop.
    expect(stops).toMatch(/var\(--color-scrim-soft\) calc\(.*\+ 20rem\)/);
  });
});
