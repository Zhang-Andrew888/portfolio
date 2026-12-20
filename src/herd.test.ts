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

describe('the built index.html with no Habitat Stage', () => {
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

  it('keeps the skip link, the header and the Resume link in the HTML', () => {
    expect(html).toMatch(/<a class="skip-link" href="#main">/);
    expect(html).toContain('<header');
    expect(html).toMatch(/href="[^"]*resume[^"]*"/i);
  });

  it('draws no canvas and no old Herd layer', () => {
    expect(html).not.toMatch(/<canvas\b/);
    expect(html).not.toContain('herd-layer');
  });

  it('loads only the one deferred stage island, so the HTML stands on its own until the 3D layer is added', () => {
    expect(html.match(/<astro-island\b/g)).toHaveLength(1);
    expect(html).toMatch(/<astro-island\b[^>]*client="idle"/);
    expect(html).not.toContain('HabitatStage');
    expect(html).not.toContain('HerdLayer');
  });

  it('references no 3D chunk from the initial HTML', () => {
    expect(html).not.toContain('HabitatScene');
    expect(html).not.toContain('HerdScene');
    const chunks = readdirSync(join(outDir, '_astro'));
    expect(chunks.some((file) => file.startsWith('HabitatScene.'))).toBe(false);
    expect(chunks.some((file) => file.startsWith('HerdScene.'))).toBe(false);
  });
});
