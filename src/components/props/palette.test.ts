import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { PALETTE_TOKENS, palette } from './palette';

const tokensCss = readFileSync(join(__dirname, '../../styles/tokens.css'), 'utf8');

function rootTokens(): Record<string, string> {
  const start = tokensCss.indexOf(':root {');
  expect(start).toBeGreaterThanOrEqual(0);
  const body = tokensCss.slice(start, tokensCss.indexOf('\n}', start));
  const tokens: Record<string, string> = {};
  for (const [, name, value] of body.matchAll(/(--[\w-]+):\s*([^;]+);/g)) {
    tokens[name] = value.trim();
  }
  return tokens;
}

describe('Cage Prop palette', () => {
  it('names exactly the eight Day colors', () => {
    expect(Object.keys(palette).sort()).toEqual(
      ['accent', 'bedding', 'cream', 'fabric', 'hay', 'hayShade', 'wood', 'woodDark'].sort(),
    );
  });

  it('gives every color a hex value and a source token', () => {
    for (const name of Object.keys(palette) as (keyof typeof palette)[]) {
      expect(palette[name]).toMatch(/^#[0-9a-f]{6}$/i);
      expect(PALETTE_TOKENS[name]).toMatch(/^--[\w-]+$/);
    }
  });

  it.each(Object.keys(palette) as (keyof typeof palette)[])(
    '%s equals its Day token in tokens.css',
    (name) => {
      const token = PALETTE_TOKENS[name];
      const tokens = rootTokens();
      expect(tokens[token], `${token} is missing from :root`).toBeDefined();
      expect(palette[name].toLowerCase()).toBe(tokens[token].toLowerCase());
    },
  );
});
