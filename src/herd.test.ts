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

describe('the built index.html before the Herd island has run', () => {
  it('contains every Section, with its Place name and Plain Label where it has them', () => {
    for (const place of PLACES) {
      expect(html).toContain(`<section id="${place.id}"`);
      if (place.plainLabel === null) continue;
      expect(html).toContain(`>${place.name}</h2>`);
      expect(html).toContain(`>${place.plainLabel.replace('&', '&amp;')}</p>`);
    }
  });

  it('reserves an empty, hidden-from-assistive-tech area for the Herd in The Hutch, after its heading', () => {
    const hutch = html.match(/<section id="hutch"[\s\S]*?<\/section>/)?.[0] ?? '';
    const area = hutch.match(/<div\b[^>]*data-herd-area[^>]*><\/div>/)?.[0] ?? '';
    expect(area).toContain('aria-hidden="true"');
    // Plain Mode hides illustrations and motion through this class.
    expect(area).toContain('habitat-decor');
    expect(hutch.indexOf('</h1>')).toBeGreaterThan(-1);
    expect(hutch.indexOf('data-herd-area')).toBeGreaterThan(hutch.indexOf('</h1>'));
  });

  it('draws no Herd canvas', () => {
    expect(html).not.toMatch(/<canvas\b/);
    expect(html).not.toContain('herd-layer');
  });

  it('loads the Herd as a single island that waits until the browser is idle', () => {
    const islands = [...html.matchAll(/<astro-island\b[^>]*>/g)].map((m) => m[0]);
    expect(islands).toHaveLength(1);
    expect(islands[0]).toContain('client="idle"');
    expect(islands[0]).toContain('HerdLayer');
  });

  it('references no 3D chunk from the initial HTML, which ships as a separate file', () => {
    expect(html).not.toContain('HerdScene');
    const chunks = readdirSync(join(outDir, '_astro'));
    expect(chunks.some((file) => file.startsWith('HerdScene.'))).toBe(true);
  });
});
