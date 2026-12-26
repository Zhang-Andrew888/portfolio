import { describe, it, expect } from 'vitest';
import { parseLighting } from './lighting';

const valid: Record<string, string> = {
  '--herd-light-sky': ' #fff4d6',
  '--herd-light-ground': '#d9b779',
  '--herd-light-key': '#ffe3a8',
  '--herd-light-ambient': ' 1.1',
  '--herd-light-key-intensity': '0.8',
};

describe('parseLighting', () => {
  it('reads colors and intensities from the lighting tokens', () => {
    expect(parseLighting((name) => valid[name] ?? '')).toEqual({
      sky: '#fff4d6',
      ground: '#d9b779',
      key: '#ffe3a8',
      ambientIntensity: 1.1,
      keyIntensity: 0.8,
    });
  });

  it('falls back to neutral lighting when tokens are missing or malformed', () => {
    const lighting = parseLighting(() => '');
    expect(lighting.sky).toMatch(/^#[0-9a-f]{6}$/i);
    expect(lighting.ambientIntensity).toBeGreaterThan(0);
    expect(parseLighting((name) => (name.includes('intensity') ? '-3' : 'red')).keyIntensity).toBe(
      lighting.keyIntensity,
    );
  });
});
