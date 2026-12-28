import { beforeAll, describe, expect, it } from 'vitest';
import { BUILDINGS } from './components/town/buildings';
import { SITE_DESCRIPTION } from './data/site';
import { renderIndex } from './test/renderIndex';

let html: string;

beforeAll(async () => {
  html = await renderIndex();
});

describe('landing page', () => {
  it('has one h1 with the name', () => {
    expect(html.match(/<h1\b/g)).toHaveLength(1);
    expect(html).toMatch(/<h1[^>]*>Andrew Zhang<\/h1>/);
  });

  it('describes itself to search engines and link previews', () => {
    expect(html).toContain('<title>Andrew Zhang - Software Engineer</title>');
    expect(html).toContain(`<meta name="description" content="${SITE_DESCRIPTION}"`);
    expect(html).toContain('<meta property="og:title" content="Andrew Zhang - Software Engineer"');
    expect(html).toContain(`<meta property="og:description" content="${SITE_DESCRIPTION}"`);
    expect(html).toContain('<meta property="og:type" content="website"');
  });

  it('can be read without 3D, building by building', () => {
    const headings = [...html.matchAll(/<h2\b[^>]*>([^<]*)<\/h2>/g)].map(([, text]) => text);
    for (const building of BUILDINGS) expect(headings.some((heading) => heading.startsWith(`${building}: `))).toBe(true);
  });

  it('mounts the town island once', () => {
    expect(html.match(/<astro-island\b/g)).toHaveLength(1);
    expect(html).toMatch(/<astro-island\b[^>]*client="load"/);
  });

  it('has no resume', () => {
    expect(html).not.toMatch(/resume/i);
  });

  it('starts with a skip link to the main content', () => {
    const firstLink = html.slice(html.indexOf('<body')).match(/<(?:a|button)\b[^>]*>[^<]*/)?.[0];
    expect(firstLink).toMatch(/href="#main"[^>]*>Skip to main content/);
    expect(html).toMatch(/<main[^>]*id="main"/);
  });
});
