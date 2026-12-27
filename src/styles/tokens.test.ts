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

describe('Day palette', () => {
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
      expect(day[name]).toMatch(/^#[0-9a-f]{6}$/i);
    }
  });

  it('defines the Herd lighting tokens', () => {
    for (const name of ['--herd-light-sky', '--herd-light-ground', '--herd-light-key']) {
      expect(day[name]).toMatch(/^#[0-9a-f]{6}$/i);
    }
    for (const name of ['--herd-light-ambient', '--herd-light-key-intensity']) {
      expect(Number.parseFloat(day[name])).toBeGreaterThan(0);
    }
  });

  it.each(['--color-background', '--color-surface'])(
    'body text on %s meets 4.5:1',
    (surface) => {
      expect(contrast(day['--color-text'], day[surface])).toBeGreaterThanOrEqual(4.5);
    },
  );

  it.each(['--color-background', '--color-surface'])(
    'muted text on %s meets 4.5:1',
    (surface) => {
      expect(contrast(day['--color-text-muted'], day[surface])).toBeGreaterThanOrEqual(4.5);
    },
  );

  it.each(['--color-background', '--color-surface'])('accent links on %s meet 4.5:1', (surface) => {
    expect(contrast(day['--color-accent'], day[surface])).toBeGreaterThanOrEqual(4.5);
  });

  it('text on an accent fill meets 4.5:1', () => {
    expect(contrast(day['--color-on-accent'], day['--color-accent'])).toBeGreaterThanOrEqual(4.5);
  });

  it.each(['--color-background', '--color-surface'])('focus ring on %s meets 3:1', (surface) => {
    expect(contrast(day['--color-focus-ring'], day[surface])).toBeGreaterThanOrEqual(3);
  });

  it('borders on the background meet 3:1', () => {
    expect(contrast(day['--color-border'], day['--color-background'])).toBeGreaterThanOrEqual(3);
  });
});

describe('scene palettes', () => {
  it.each([
    ['gorge-ink', 'gorge-card'],
    ['calm-ink', 'calm-background'],
    ['calm-muted', 'calm-background'],
    ['calm-post-ink', 'calm-post'],
    ['catalog-ink', 'catalog-wall'],
    ['catalog-card-ink', 'catalog-card'],
    ['catalog-card-muted', 'catalog-card'],
    ['catalog-number', 'catalog-card'],
    ['peg-ink', 'peg-board'],
    ['peg-ink', 'peg-tag'],
    ['shop-wood-ink', 'shop-wood'],
    ['shop-print-ink', 'shop-print'],
    ['shop-print-muted', 'shop-print'],
    ['shop-print-link', 'shop-print'],
    ['shop-paper-ink', 'shop-paper'],
    ['shop-paper-muted', 'shop-paper'],
    ['shop-paper-link', 'shop-paper'],
    ['bistro-ink', 'bistro-wall'],
    ['bistro-paper-ink', 'bistro-paper'],
    ['bistro-paper-muted', 'bistro-paper'],
    ['bistro-red', 'bistro-paper'],
    ['night-ink', 'night-sky-top'],
    ['night-ink', 'night-sky-bottom'],
    ['night-muted', 'night-ground'],
    ['night-roof', 'night-sign'],
    ['night-envelope-ink', 'night-envelope'],
    ['night-envelope-ink', 'night-flap'],
    ['night-stamp-email', 'night-envelope'],
    ['night-stamp-github', 'night-envelope'],
    ['night-stamp-linkedin', 'night-envelope'],
  ])('--%s on --%s meets 4.5:1', (ink, surface) => {
    expect(contrast(day[`--${ink}`], day[`--${surface}`])).toBeGreaterThanOrEqual(4.5);
  });
});

describe('one Day palette', () => {
  it('has no Night values', () => {
    expect(tokensCss).not.toMatch(/\[data-mood=['"]night['"]\]/);
    expect(tokensCss).not.toMatch(/data-mood/);
    expect(tokensCss).not.toMatch(/color-scheme:\s*dark/);
    for (const nightValue of [
      '#1f1a26',
      '#2b2433',
      '#f6ead2',
      '#c9b99f',
      '#f2b655',
      '#ffd37a',
      '#7a6a80',
      '#6d5f8f',
    ]) {
      expect(tokensCss.toLowerCase()).not.toContain(nightValue);
    }
  });

  it('sets color-scheme to light on :root', () => {
    const root = tokensCss.slice(tokensCss.indexOf(':root {'), tokensCss.indexOf('\n}', tokensCss.indexOf(':root {')));
    expect(root).toMatch(/color-scheme:\s*light/);
  });

  it('keeps the frozen Day token values', () => {
    expect(day['--color-background']).toBe('#fbf3e0');
    expect(day['--color-surface']).toBe('#fffaf0');
    expect(day['--color-text']).toBe('#2f2415');
    expect(day['--color-text-muted']).toBe('#6a5738');
    expect(day['--color-accent']).toBe('#8a4a06');
    expect(day['--color-on-accent']).toBe('#fffaf0');
    expect(day['--color-focus-ring']).toBe('#1c5aa6');
    expect(day['--color-border']).toBe('#9a8150');
    expect(day['--herd-light-sky']).toBe('#fff4d6');
    expect(day['--herd-light-ground']).toBe('#d9b779');
    expect(day['--herd-light-key']).toBe('#ffe3a8');
    expect(day['--herd-light-ambient']).toBe('1.1');
    expect(day['--herd-light-key-intensity']).toBe('0.8');
  });
});

describe('layers', () => {
  const globalCss = readFileSync(join(__dirname, 'global.css'), 'utf8');

  function layerOf(selector: string): number {
    const rule = globalCss.match(new RegExp(`(?:^|\\n)${selector}\\s*{[^}]*z-index:\\s*var\\((--z-[\\w-]+)\\)`));
    expect(rule, selector).not.toBeNull();
    return Number.parseInt(day[rule![1]], 10);
  }

  it('keeps the header and Place content above the Herd, with the Herd over the page background', () => {
    expect(layerOf('\\.site-header')).toBeGreaterThan(layerOf('\\.herd-layer'));
    expect(globalCss).toMatch(/main > section > \*\s*\{[^}]*z-index:\s*var\(--z-content\)/);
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
