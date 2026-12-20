import { describe, it, expect, beforeAll } from 'vitest';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { PLACES } from './data/places';

let outDir: string;
let html: string;

beforeAll(() => {
  outDir = mkdtempSync(join(tmpdir(), 'portfolio-build-'));
  execFileSync('npx', ['astro', 'build', '--outDir', outDir], { stdio: 'pipe' });
  html = readFileSync(join(outDir, 'index.html'), 'utf8');
  return () => rmSync(outDir, { recursive: true, force: true });
}, 120_000);

describe('the built index.html before the Habitat Stage island has run', () => {
  it('contains every Section, with its Place name and Plain Label where it has them', () => {
    for (const place of PLACES) {
      expect(html).toContain(`<section id="${place.id}"`);
      if (place.plainLabel === null) continue;
      expect(html).toContain(`>${place.name}</h2>`);
      expect(html).toContain(`>${place.plainLabel.replace('&', '&amp;')}</p>`);
    }
  });

  it('reserves an empty, hidden-from-assistive-tech area in The Hutch, after its heading', () => {
    const hutch = html.match(/<section id="hutch"[\s\S]*?<\/section>/)?.[0] ?? '';
    const area = hutch.match(/<div\b[^>]*data-herd-area[^>]*><\/div>/)?.[0] ?? '';
    expect(area).toContain('aria-hidden="true"');
    // Plain Mode hides illustrations and motion through this class.
    expect(area).toContain('habitat-decor');
    expect(hutch.indexOf('</h1>')).toBeGreaterThan(-1);
    expect(hutch.indexOf('data-herd-area')).toBeGreaterThan(hutch.indexOf('</h1>'));
  });

  it('puts one labelled region before the first Section, with no heading of its own', () => {
    const main = html.match(/<main id="main">([\s\S]*)<\/main>/)?.[1] ?? '';
    const region = main.match(/<div\b[^>]*role="region"[^>]*>[\s\S]*?<\/div>/)?.[0] ?? '';
    expect(region).toMatch(/aria-label="[^"]+"/);
    expect(region).not.toMatch(/<h[1-6]\b/);
    expect(main.indexOf('role="region"')).toBeGreaterThan(-1);
    expect(main.indexOf('role="region"')).toBeLessThan(main.indexOf('<section id="hutch"'));
  });

  it('offers a focusable HTML portfolio target immediately after the Habitat Stage', () => {
    const main = html.match(/<main id="main">([\s\S]*)<\/main>/)?.[1] ?? '';
    expect(main).toMatch(/<\/astro-island>\s*<div id="portfolio-content" tabindex="-1"><\/div>\s*<section id="hutch"/);
  });

  it('offers no inactive cue or Skip habitat tour enhancement before startup', () => {
    expect(html).not.toContain('>Skip habitat tour</a>');
    expect(html).not.toContain('Scroll to explore the Habitat.');
  });

  it('keeps the HTML portfolio reachable without a tour spacer before hydration', () => {
    const main = html.match(/<main id="main">([\s\S]*)<\/main>/)?.[1] ?? '';
    expect(main).not.toContain('pin-spacer');
    expect(main).toContain('<section id="hutch"');
  });

  it('keeps the skip link, the header and the Resume link in the HTML', () => {
    expect(html).toMatch(/<a class="skip-link" href="#main">/);
    expect(html).toContain('<header');
    expect(html).toMatch(/href="[^"]*resume[^"]*"/i);
  });

  it('draws no canvas and no old Herd layer', () => {
    expect(html).not.toMatch(/<canvas\b/);
    expect(html).not.toContain('herd-layer');
  });

  it('hides the region, which needs JavaScript, when scripting is off', () => {
    expect(html).toMatch(/<noscript><style>[^<]*\.habitat-stage[^<]*display:\s*none/);
  });

  it('loads the Habitat Stage as the only island, once the browser is idle', () => {
    const islands = [...html.matchAll(/<astro-island\b[^>]*>/g)].map((m) => m[0]);
    expect(islands).toHaveLength(1);
    expect(islands[0]).toContain('client="idle"');
    expect(islands[0]).toContain('HabitatStage');
    expect(html).not.toContain('HerdLayer');
  });

  it('references no 3D chunk from the initial HTML, which ships as a separate file', () => {
    expect(html).not.toContain('HabitatScene');
    expect(html).not.toContain('HerdScene');
    const chunks = readdirSync(join(outDir, '_astro'));
    expect(chunks.some((file) => file.startsWith('HabitatScene.'))).toBe(true);
    expect(chunks.some((file) => file.startsWith('HerdScene.'))).toBe(false);
  });
});
