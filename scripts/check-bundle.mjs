#!/usr/bin/env node
/**
 * Fails the built site when the island's lazy 3D chunks exceed 350 KB gzipped,
 * or when dist/index.html loads those chunks on first paint.
 */
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

const LIMIT_BYTES = 350 * 1024;
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const DIST = join(ROOT, 'dist');
const INDEX = join(DIST, 'index.html');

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

function distPath(urlPath) {
  const cleaned = urlPath.replace(/^\//, '').split('?')[0];
  return join(DIST, cleaned);
}

function chunkKey(filePath) {
  return relative(DIST, filePath).replaceAll('\\', '/');
}

function resolveSpecifier(fromFile, specifier) {
  if (specifier.startsWith('/')) return distPath(specifier);
  if (specifier.startsWith('.')) return resolve(dirname(fromFile), specifier);
  if (specifier.startsWith('_astro/')) return join(DIST, specifier);
  return null;
}

function collectSpecifiers(source, pattern) {
  const found = [];
  pattern.lastIndex = 0;
  for (const match of source.matchAll(pattern)) found.push(match[1]);
  return found;
}

function importsOf(filePath) {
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
      fail(`Could not parse lazy dependency list in ${chunkKey(filePath)}.`);
    }
  }
  return { staticSpecs, dynamicSpecs };
}

function walk(entries, followDynamic) {
  const seen = new Set();
  const queue = [...entries];
  while (queue.length > 0) {
    const filePath = queue.pop();
    if (!filePath || seen.has(filePath) || !existsSync(filePath)) continue;
    seen.add(filePath);
    const { staticSpecs, dynamicSpecs } = importsOf(filePath);
    const specs = followDynamic ? [...staticSpecs, ...dynamicSpecs] : staticSpecs;
    for (const specifier of specs) {
      const resolved = resolveSpecifier(filePath, specifier);
      if (resolved) queue.push(resolved);
    }
  }
  return seen;
}

function islandEntries(html) {
  const islands = [...html.matchAll(/<astro-island\b([^>]*)>/gi)];
  if (islands.length === 0) fail('dist/index.html has no hydrated island.');
  const entries = [];
  for (const island of islands) {
    const attrs = island[1];
    const component = attrs.match(/\bcomponent-url\s*=\s*["']([^"']+)["']/i);
    const renderer = attrs.match(/\brenderer-url\s*=\s*["']([^"']+)["']/i);
    if (!component) fail('The island is missing component-url.');
    entries.push(distPath(component[1]));
    if (renderer) entries.push(distPath(renderer[1]));
  }
  return entries;
}

function htmlAssetUrls(html) {
  const urls = [];
  for (const match of html.matchAll(/<script\b[^>]*\bsrc\s*=\s*["']([^"']+)["'][^>]*>/gi)) {
    urls.push(match[1]);
  }
  for (const match of html.matchAll(/<link\b[^>]*>/gi)) {
    const tag = match[0];
    if (!/\brel\s*=\s*["']?modulepreload["']?/i.test(tag)) continue;
    const href = tag.match(/\bhref\s*=\s*["']([^"']+)["']/i);
    if (href) urls.push(href[1]);
  }
  return urls;
}

function gzipSize(filePath) {
  return gzipSync(readFileSync(filePath)).length;
}

function formatKb(bytes) {
  return `${(bytes / 1024).toFixed(1)} KB`;
}

function originalModules(filePath) {
  const mapPath = `${filePath}.map`;
  if (!existsSync(mapPath)) return [];
  try {
    const map = JSON.parse(read(mapPath));
    const sources = Array.isArray(map.sources) ? map.sources : [];
    const contents = Array.isArray(map.sourcesContent) ? map.sourcesContent : [];
    return sources.map((source, index) => ({
      name: source,
      bytes: typeof contents[index] === 'string' ? Buffer.byteLength(contents[index]) : 0,
    }));
  } catch {
    return [];
  }
}

function reportLargest(chunks) {
  const modules = chunks.flatMap((chunk) => originalModules(chunk.path));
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

if (!existsSync(INDEX)) fail('dist/index.html is missing. Run npm run build first.');

const html = read(INDEX);
const eagerEntries = islandEntries(html);
const islandFiles = walk(eagerEntries, false);

const lazyEntries = [];
for (const filePath of islandFiles) {
  const { dynamicSpecs } = importsOf(filePath);
  for (const specifier of dynamicSpecs) {
    const resolved = resolveSpecifier(filePath, specifier);
    if (resolved) lazyEntries.push(resolved);
  }
}

if (lazyEntries.length === 0) {
  fail('The island has no lazy import, so the 3D chunks cannot stay off first paint.');
}

const lazyGraph = walk(lazyEntries, true);
const eagerGraph = walk(eagerEntries, false);
const lazyOnly = [...lazyGraph].filter((filePath) => !eagerGraph.has(filePath) && filePath.endsWith('.js'));

if (lazyOnly.length === 0) {
  fail('No chunks are loaded only by the island lazy import.');
}

const chunks = lazyOnly.map((filePath) => ({
  path: filePath,
  name: chunkKey(filePath),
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
  reportLargest(chunks);
  process.exit(1);
}

console.log(
  `3D lazy chunks: ${formatKb(total)} gzipped across ${chunks.length} file(s), under the ${formatKb(LIMIT_BYTES)} limit.`,
);
for (const chunk of chunks.sort((a, b) => b.gzip - a.gzip)) {
  console.log(`  ${formatKb(chunk.gzip).padStart(10)} gzip  ${chunk.name}`);
}