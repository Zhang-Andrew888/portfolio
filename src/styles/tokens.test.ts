import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const tokensCss = readFileSync(join(__dirname, 'tokens.css'), 'utf8');

function blockFor(selector: string): Record<string, string> {
  const start = tokensCss.indexOf(`${selector} {`);
  expect(start).toBeGreaterThanOrEqual(0);
  const body = tokensCss.slice(start, tokensCss.indexOf('\n}', start));
  const tokens: Record<string, string> = {};
  for (const [, name, value] of body.matchAll(/(--[\w-]+):\s*([^;]+);/g)) {
    tokens[name] = value.trim();
  }
  return tokens;
}

const day = blockFor(':root');
const night = { ...day, ...blockFor("[data-mood='night']") };

function luminance(hex: string): number {
  const channels = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const [r, g, b] = channels.map((v) =>
    v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4,
  );
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(foreground: string, background: string): number {
  const [light, dark] = [luminance(foreground), luminance(background)].sort((a, b) => b - a);
  return (light + 0.05) / (dark + 0.05);
}

const moods = { Day: day, Night: night };

describe.each(Object.entries(moods))('%s mood', (_name, tokens) => {
  it('defines every color token as a hex value', () => {
    for (const name of [
      '--color-background',
      '--color-surface',
      '--color-text',
      '--color-text-muted',
      '--color-accent',
      '--color-on-accent',
      '--color-focus-ring',
      '--color-border',
    ]) {
      expect(tokens[name]).toMatch(/^#[0-9a-f]{6}$/i);
    }
  });

  it('defines the Herd lighting tokens', () => {
    for (const name of ['--herd-light-sky', '--herd-light-ground', '--herd-light-key']) {
      expect(tokens[name]).toMatch(/^#[0-9a-f]{6}$/i);
    }
    for (const name of ['--herd-light-ambient', '--herd-light-key-intensity']) {
      expect(Number.parseFloat(tokens[name])).toBeGreaterThan(0);
    }
  });

  it.each(['--color-background', '--color-surface'])(
    'body text on %s meets 4.5:1',
    (surface) => {
      expect(contrast(tokens['--color-text'], tokens[surface])).toBeGreaterThanOrEqual(4.5);
    },
  );

  it.each(['--color-background', '--color-surface'])(
    'muted text on %s meets 4.5:1',
    (surface) => {
      expect(contrast(tokens['--color-text-muted'], tokens[surface])).toBeGreaterThanOrEqual(4.5);
    },
  );

  it.each(['--color-background', '--color-surface'])('accent links on %s meet 4.5:1', (surface) => {
    expect(contrast(tokens['--color-accent'], tokens[surface])).toBeGreaterThanOrEqual(4.5);
  });

  it('text on an accent fill meets 4.5:1', () => {
    expect(contrast(tokens['--color-on-accent'], tokens['--color-accent'])).toBeGreaterThanOrEqual(
      4.5,
    );
  });

  it.each(['--color-background', '--color-surface'])('focus ring on %s meets 3:1', (surface) => {
    expect(contrast(tokens['--color-focus-ring'], tokens[surface])).toBeGreaterThanOrEqual(3);
  });

  it('borders on the background meet 3:1', () => {
    expect(contrast(tokens['--color-border'], tokens['--color-background'])).toBeGreaterThanOrEqual(
      3,
    );
  });
});

it('lights Night differently from Day', () => {
  for (const name of ['--herd-light-sky', '--herd-light-ground', '--herd-light-key']) {
    expect(night[name]).not.toBe(day[name]);
  }
});

describe('layers', () => {
  const globalCss = readFileSync(join(__dirname, 'global.css'), 'utf8');

  function layerOf(selector: string): number {
    const rule = globalCss.match(new RegExp(`(?:^|\\n)${selector}\\s*{[^}]*z-index:\\s*var\\((--z-[\\w-]+)\\)`));
    expect(rule, selector).not.toBeNull();
    return Number.parseInt(day[rule![1]], 10);
  }

  it('keeps the header and Place content above the Herd, with the Herd over backdrop layers', () => {
    expect(layerOf('\\.site-header')).toBeGreaterThan(layerOf('\\.herd-layer'));
    expect(globalCss).toMatch(/main > section > :not\(\.hutch-backdrop\):not\(\.hutch-scrim\):not\(\[data-herd-area\]\)\s*\{[^}]*z-index:\s*var\(--z-content\)/);
    expect(Number.parseInt(day['--z-content'], 10)).toBeGreaterThan(Number.parseInt(day['--z-herd'], 10));
    expect(Number.parseInt(day['--z-herd'], 10)).toBeGreaterThan(0);
  });
});

describe('token usage', () => {
  function sourceFiles(dir: string): string[] {
    return readdirSync(dir).flatMap((entry) => {
      const path = join(dir, entry);
      if (statSync(path).isDirectory()) return sourceFiles(path);
      return /\.(css|astro)$/.test(entry) && entry !== 'tokens.css' ? [path] : [];
    });
  }

  it('keeps colors out of every other stylesheet and component', () => {
    for (const file of sourceFiles(join(__dirname, '..'))) {
      const source = readFileSync(file, 'utf8');
      expect(source, file).not.toMatch(/#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/i);
    }
  });
});
