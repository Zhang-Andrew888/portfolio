import { spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { afterEach, describe, expect, it } from 'vitest';

const SCRIPT = join(dirname(fileURLToPath(import.meta.url)), 'check-bundle.mjs');
const LIMIT_BYTES = 350 * 1024;
const temps = [];

afterEach(() => {
  while (temps.length > 0) rmSync(temps.pop(), { recursive: true, force: true });
});

function tempDist() {
  const dir = mkdtempSync(join(tmpdir(), 'check-bundle-'));
  temps.push(dir);
  mkdirSync(join(dir, '_astro'));
  return dir;
}

function write(dist, relativePath, contents) {
  const path = join(dist, relativePath);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, contents);
}

function islandHtml(extraHead = '') {
  return `<!DOCTYPE html><html><head>${extraHead}</head><body>
<astro-island component-url="/_astro/SectionStage.js" renderer-url="/_astro/client.js"></astro-island>
</body></html>`;
}

function writeBaseIsland(dist) {
  write(
    dist,
    '_astro/SectionStage.js',
    'import { lazy } from "./react.js";\nconst StageCanvas = lazy(() => import("./StageCanvas.js"));\n',
  );
  write(dist, '_astro/client.js', 'export {};\n');
  write(dist, '_astro/react.js', 'export function lazy(fn) { return fn; }\n');
}

function runCheck(dist) {
  return spawnSync(process.execPath, [SCRIPT, '--dist', dist], { encoding: 'utf8' });
}

function gzipSize(contents) {
  return gzipSync(Buffer.from(contents)).length;
}

function payloadOverGzip(targetBytes) {
  let raw = randomBytes(targetBytes + 4096);
  let contents = `export default ${JSON.stringify(raw.toString('base64'))};\n`;
  while (gzipSize(contents) <= targetBytes) {
    raw = Buffer.concat([raw, randomBytes(8192)]);
    contents = `export default ${JSON.stringify(raw.toString('base64'))};\n`;
  }
  return contents;
}

describe('check-bundle', () => {
  it('passes when the lazy 3D chunks stay at or under 350 KB gzipped and off first paint', () => {
    const dist = tempDist();
    write(dist, 'index.html', islandHtml());
    writeBaseIsland(dist);
    write(dist, '_astro/StageCanvas.js', 'export default function StageCanvas() { return null; }\n');

    const result = runCheck(dist);

    expect(result.status).toBe(0);
    expect(result.stdout).toMatch(/under the 350/);
  });

  it('fails when the lazy 3D chunks exceed 350 KB gzipped', () => {
    const dist = tempDist();
    write(dist, 'index.html', islandHtml());
    writeBaseIsland(dist);
    const huge = payloadOverGzip(LIMIT_BYTES);
    expect(gzipSize(huge)).toBeGreaterThan(LIMIT_BYTES);
    write(dist, '_astro/StageCanvas.js', huge);

    const result = runCheck(dist);

    expect(result.status).toBe(1);
    expect(result.stderr).toMatch(/over the 350/);
  });

  it('counts a dependency imported only by the lazy scene toward the budget', () => {
    const dist = tempDist();
    write(dist, 'index.html', islandHtml());
    writeBaseIsland(dist);
    write(dist, '_astro/StageCanvas.js', 'import "./three.js";\nexport default function StageCanvas() {}\n');
    const huge = payloadOverGzip(LIMIT_BYTES);
    write(dist, '_astro/three.js', huge);

    const result = runCheck(dist);

    expect(result.status).toBe(1);
    expect(result.stderr).toMatch(/over the 350/);
  });

  it('fails when dist/index.html loads a lazy 3D chunk with a script tag', () => {
    const dist = tempDist();
    write(
      dist,
      'index.html',
      islandHtml('<script type="module" src="/_astro/StageCanvas.js"></script>'),
    );
    writeBaseIsland(dist);
    write(dist, '_astro/StageCanvas.js', 'export default function StageCanvas() {}\n');

    const result = runCheck(dist);

    expect(result.status).toBe(1);
    expect(result.stderr).toMatch(/first paint|modulepreload|<script>/i);
    expect(result.stderr).toMatch(/StageCanvas\.js/);
  });

  it('fails when dist/index.html module-preloads a lazy 3D chunk', () => {
    const dist = tempDist();
    write(dist, 'index.html', islandHtml('<link rel="modulepreload" href="/_astro/StageCanvas.js">'));
    writeBaseIsland(dist);
    write(dist, '_astro/StageCanvas.js', 'export default function StageCanvas() {}\n');

    const result = runCheck(dist);

    expect(result.status).toBe(1);
    expect(result.stderr).toMatch(/StageCanvas\.js/);
  });

  it('fails when a multi-token rel attribute includes modulepreload for a lazy 3D chunk', () => {
    const dist = tempDist();
    write(
      dist,
      'index.html',
      islandHtml('<link rel="preload modulepreload" href="/_astro/StageCanvas.js">'),
    );
    writeBaseIsland(dist);
    write(dist, '_astro/StageCanvas.js', 'export default function StageCanvas() {}\n');

    const result = runCheck(dist);

    expect(result.status).toBe(1);
    expect(result.stderr).toMatch(/StageCanvas\.js/);
  });

  it('fails with the missing path when the lazy scene imports a chunk that is not in dist', () => {
    const dist = tempDist();
    write(dist, 'index.html', islandHtml());
    writeBaseIsland(dist);
    write(dist, '_astro/StageCanvas.js', 'import "./missing-three.js";\nexport default function StageCanvas() {}\n');

    const result = runCheck(dist);

    expect(result.status).toBe(1);
    expect(result.stderr).toMatch(/missing-three\.js/);
  });

  it('reports the largest modules when the budget check fails', () => {
    const dist = tempDist();
    write(dist, 'index.html', islandHtml());
    writeBaseIsland(dist);
    const huge = payloadOverGzip(LIMIT_BYTES);
    write(dist, '_astro/StageCanvas.js', huge);
    write(
      dist,
      '_astro/StageCanvas.js.map',
      JSON.stringify({
        version: 3,
        sources: ['node_modules/three/build/three.module.js', 'src/components/stage/StageCanvas.tsx'],
        sourcesContent: ['three-module-source-'.repeat(4000), 'export default function StageCanvas() {}'],
        names: [],
        mappings: '',
      }),
    );

    const result = runCheck(dist);

    expect(result.status).toBe(1);
    expect(result.stderr).toMatch(/Largest modules:/);
    expect(result.stderr).toMatch(/node_modules\/three\/build\/three\.module\.js/);
    expect(result.stderr.indexOf('three.module.js')).toBeLessThan(
      result.stderr.indexOf('StageCanvas.tsx'),
    );
  });
});
