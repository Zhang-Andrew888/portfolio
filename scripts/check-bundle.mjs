#!/usr/bin/env node
/**
 * Fails the built site when the island's lazy 3D chunks exceed 350 KB gzipped,
 * or when dist/index.html loads those chunks on first paint.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

const LIMIT_BYTES = 350 * 1024;
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

const STATIC_IMPORT = /\bfrom\s*["']([^"']+)["']/g;
const SIDE_EFFECT_IMPORT = /\bimport\s*["']([^"']+)["']/g;
const DYNAMIC_IMPORT = /\bimport\s*\(\s*["'`]([^"'`]+)["'`]\s*\)/g;
const MAP_DEPS = /__vite__mapDeps[\s\S]*?m\.f\s*=\s*(\[[^\]]*\])/;

function fail(message) {
  console.error(message);
  process.exit(1);
}

function read(path) {
  return readFileSync(path, 'utf8');
}

function parseDistArg(argv) {
  const index = argv.indexOf('--dist');
  if (index >= 0) {
    const value = argv[index + 1];
    if (!value) fail('Pass a directory after --dist.');
    return resolve(value);
  }
  return join(ROOT, 'dist');
}

function distPath(dist, urlPath) {
  const cleaned = urlPath.replace(/^\//, '').split('?')[0];
  return join(dist, cleaned);
}

function chunkKey(dist, filePath) {
  return relative(dist, filePath).replaceAll('\\', '/');
}

function resolveFromDist(dist, fromFile, specifier) {
  if (specifier.startsWith('.')) return resolve(dirname(fromFile), specifier);
  if (specifier.startsWith('/')) return distPath(dist, specifier);
  if (specifier.startsWith('_astro/')) return join(dist, specifier);
  return null;
}

function collectSpecifiers(source, pattern) {
  const found = [];
  pattern.lastIndex = 0;
  for (const match of source.matchAll(pattern)) found.push(match[1]);
  return found;
}

function importsOf(dist, filePath) {
  const source = read(filePath);
  const staticSpecs = [
    ...collectSpecifiers(source, STATIC_IMPORT),
    ...collectSpecifiers(source, SIDE_EFFECT_IMPORT),
  ];
  const dynamicSpecs = collectSpecifiers(source, DYNAMIC_IMPORT);
  const mapMatch = source.match(MAP_DEPS);
  if (mapMatch) {
    try {
      for (const dep of JSON.parse(mapMatch[1])) dynamicSpecs.push(dep);
    } catch {
      fail(`Could not parse lazy dependency list in ${chunkKey(dist, filePath)}.`);
    }
  }
  return { staticSpecs, dynamicSpecs };
}

function walk(dist, entries, followDynamic) {
  const seen = new Set();
  const queue = [...entries];
  while (queue.length > 0) {
    const filePath = queue.pop();
    if (!filePath || seen.has(filePath)) continue;
    if (!existsSync(filePath)) fail(`Missing chunk: ${chunkKey(dist, filePath)}`);
    seen.add(filePath);
    const { staticSpecs, dynamicSpecs } = importsOf(dist, filePath);
    const specs = followDynamic ? [...staticSpecs, ...dynamicSpecs] : staticSpecs;
    for (const specifier of specs) {
      const resolved = resolveFromDist(dist, filePath, specifier);
      if (resolved) queue.push(resolved);
    }
  }
  return seen;
}

function islandEntries(dist, html) {
  const islands = [...html.matchAll(/<astro-island\b([^>]*)>/gi)];
  if (islands.length === 0) fail('dist/index.html has no hydrated island.');
  const entries = [];
  for (const island of islands) {
    const attrs = island[1];
    const component = attrs.match(/\bcomponent-url\s*=\s*["']([^"']+)["']/i);
    const renderer = attrs.match(/\brenderer-url\s*=\s*["']([^"']+)["']/i);
    if (!component) fail('The island is missing component-url.');
    entries.push(distPath(dist, component[1]));
    if (renderer) entries.push(distPath(dist, renderer[1]));
  }
  return entries;
}

function attrValue(tag, name) {
  const match = tag.match(new RegExp(`\\b${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i'));
  return match ? (match[1] ?? match[2] ?? match[3] ?? '') : '';
}

function relTokens(tag) {
  return attrValue(tag, 'rel')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((token) => token.toLowerCase());
}

function htmlAssetUrls(html) {
  const urls = [];
  for (const match of html.matchAll(/<script\b[^>]*>/gi)) {
    const src = attrValue(match[0], 'src');
    if (src) urls.push(src);
  }
  for (const match of html.matchAll(/<link\b[^>]*>/gi)) {
    if (!relTokens(match[0]).includes('modulepreload')) continue;
    const href = attrValue(match[0], 'href');
    if (href) urls.push(href);
  }
  return urls;
}

function gzipSize(filePath) {
  return gzipSync(readFileSync(filePath)).length;
}

function formatKb(bytes) {
  return `${(bytes / 1024).toFixed(1)} KB`;
}

function displaySource(source) {
  const normalized = source.replaceAll('\\', '/');
  const nodeModules = normalized.lastIndexOf('/node_modules/');
  if (nodeModules >= 0) return normalized.slice(nodeModules + 1);
  const src = normalized.lastIndexOf('/src/');
  if (src >= 0) return normalized.slice(src + 1);
  return normalized.replace(/^(?:\.\.\/)+/, '');
}

async function generatedBytesBySource(map, code) {
  const { TraceMap, decodedMappings } = await import('@jridgewell/trace-mapping');
  const tracer = new TraceMap(map);
  const decoded = decodedMappings(tracer);
  const lines = code.split('\n');
  const counts = new Map();
  for (let line = 0; line < decoded.length; line += 1) {
    const segments = decoded[line];
    const lineLength = (lines[line] ?? '').length;
    for (let index = 0; index < segments.length; index += 1) {
      const segment = segments[index];
      const sourceIndex = segment[1];
      if (sourceIndex == null) continue;
      const start = segment[0];
      const end = index + 1 < segments.length ? segments[index + 1][0] : lineLength;
      const source = tracer.resolvedSources[sourceIndex] ?? map.sources[sourceIndex];
      if (!source) continue;
      counts.set(source, (counts.get(source) ?? 0) + Math.max(0, end - start));
    }
  }
  return counts;
}

async function modulesFromMap(filePath) {
  const mapPath = `${filePath}.map`;
  if (!existsSync(mapPath)) return [];
  try {
    const map = JSON.parse(read(mapPath));
    if (typeof map.mappings === 'string' && map.mappings.length > 0) {
      const counts = await generatedBytesBySource(map, read(filePath));
      return [...counts.entries()].map(([source, bytes]) => ({
        name: displaySource(source),
        bytes,
      }));
    }
    const sources = Array.isArray(map.sources) ? map.sources : [];
    const contents = Array.isArray(map.sourcesContent) ? map.sourcesContent : [];
    return sources.map((source, index) => ({
      name: displaySource(source),
      bytes: typeof contents[index] === 'string' ? Buffer.byteLength(contents[index]) : 0,
    }));
  } catch {
    return [];
  }
}

function lazyOnlyChunks(dist) {
  const html = read(join(dist, 'index.html'));
  const eagerEntries = islandEntries(dist, html);
  const islandFiles = walk(dist, eagerEntries, false);
  const lazyEntries = [];
  for (const filePath of islandFiles) {
    const { dynamicSpecs } = importsOf(dist, filePath);
    for (const specifier of dynamicSpecs) {
      const resolved = resolveFromDist(dist, filePath, specifier);
      if (resolved) lazyEntries.push(resolved);
    }
  }
  if (lazyEntries.length === 0) return [];
  const lazyGraph = walk(dist, lazyEntries, true);
  const eagerGraph = walk(dist, eagerEntries, false);
  return [...lazyGraph].filter((filePath) => !eagerGraph.has(filePath) && filePath.endsWith('.js'));
}

async function modulesFromDiagnosticBuild() {
  const tmp = mkdtempSync(join(tmpdir(), 'check-bundle-maps-'));
  const configName = `check-bundle-sourcemap-${process.pid}.config.mjs`;
  const configPath = join(ROOT, configName);
  writeFileSync(
    configPath,
    `import { defineConfig } from 'astro/config';
import react from '@astrojs/react';

export default defineConfig({
  output: 'static',
  integrations: [react()],
  vite: { build: { sourcemap: true } },
});
`,
  );
  try {
    const astroBin = join(ROOT, 'node_modules/.bin/astro');
    const built = spawnSync(astroBin, ['build', '--config', configName, '--outDir', tmp], {
      cwd: ROOT,
      encoding: 'utf8',
    });
    if (built.status !== 0) return [];
    const modules = [];
    for (const filePath of lazyOnlyChunks(tmp)) {
      modules.push(...(await modulesFromMap(filePath)));
    }
    return modules;
  } finally {
    rmSync(configPath, { force: true });
    rmSync(tmp, { recursive: true, force: true });
  }
}

async function reportLargest(dist, chunks) {
  const mapped = [];
  for (const chunk of chunks) mapped.push(...(await modulesFromMap(chunk.path)));
  const modules =
    mapped.length > 0
      ? mapped
      : dist === join(ROOT, 'dist')
        ? await modulesFromDiagnosticBuild()
        : [];
  console.error('Largest modules:');
  if (modules.length > 0) {
    modules
      .sort((a, b) => b.bytes - a.bytes)
      .slice(0, 15)
      .forEach((module) => {
        console.error(`  ${formatKb(module.bytes).padStart(10)}  ${module.name}`);
      });
    return;
  }
  chunks
    .slice()
    .sort((a, b) => b.gzip - a.gzip)
    .forEach((chunk) => {
      console.error(`  ${formatKb(chunk.gzip).padStart(10)} gzip  ${chunk.name}`);
    });
}

async function main() {
  const dist = parseDistArg(process.argv);
  const index = join(dist, 'index.html');
  if (!existsSync(index)) fail('dist/index.html is missing. Run npm run build first.');

  const html = read(index);
  const eagerEntries = islandEntries(dist, html);
  const islandFiles = walk(dist, eagerEntries, false);

  const lazyEntries = [];
  for (const filePath of islandFiles) {
    const { dynamicSpecs } = importsOf(dist, filePath);
    for (const specifier of dynamicSpecs) {
      const resolved = resolveFromDist(dist, filePath, specifier);
      if (resolved) lazyEntries.push(resolved);
    }
  }

  if (lazyEntries.length === 0) {
    fail('The island has no lazy import, so the 3D chunks cannot stay off first paint.');
  }

  const lazyGraph = walk(dist, lazyEntries, true);
  const eagerGraph = walk(dist, eagerEntries, false);
  const lazyOnly = [...lazyGraph].filter(
    (filePath) => !eagerGraph.has(filePath) && filePath.endsWith('.js'),
  );

  if (lazyOnly.length === 0) {
    fail('No chunks are loaded only by the island lazy import.');
  }

  const chunks = lazyOnly.map((filePath) => ({
    path: filePath,
    name: chunkKey(dist, filePath),
    gzip: gzipSize(filePath),
  }));
  const total = chunks.reduce((sum, chunk) => sum + chunk.gzip, 0);

  const firstPaint = [];
  const htmlUrls = htmlAssetUrls(html);
  for (const chunk of chunks) {
    if (htmlUrls.some((url) => url.includes(chunk.name) || url.endsWith(chunk.name.split('/').pop()))) {
      firstPaint.push(chunk.name);
    }
  }

  const overBudget = total > LIMIT_BYTES;
  if (overBudget || firstPaint.length > 0) {
    if (overBudget) {
      console.error(
        `3D lazy chunks are ${formatKb(total)} gzipped, over the ${formatKb(LIMIT_BYTES)} limit.`,
      );
    }
    if (firstPaint.length > 0) {
      console.error('dist/index.html has a <script> or <link rel="modulepreload"> for 3D chunks:');
      for (const name of firstPaint) console.error(`  ${name}`);
    }
    await reportLargest(dist, chunks);
    process.exit(1);
  }

  console.log(
    `3D lazy chunks: ${formatKb(total)} gzipped across ${chunks.length} file(s), under the ${formatKb(LIMIT_BYTES)} limit.`,
  );
  for (const chunk of chunks.sort((a, b) => b.gzip - a.gzip)) {
    console.log(`  ${formatKb(chunk.gzip).padStart(10)} gzip  ${chunk.name}`);
  }
}

const invokedDirectly =
  process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (invokedDirectly) {
  await main();
}
