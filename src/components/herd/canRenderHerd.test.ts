import { describe, it, expect } from 'vitest';
import { canRenderHerd, detectWebGL, type HerdEnvironment } from './canRenderHerd';

function environment(
  options: { webgl?: boolean; plain?: boolean; reducedMotion?: boolean } = {},
): HerdEnvironment {
  const { webgl = true, plain = false, reducedMotion = false } = options;
  return {
    webgl,
    root: { dataset: plain ? { plain: 'true' } : {} },
    matchMedia: (query) => ({ matches: reducedMotion && query.includes('prefers-reduced-motion') }),
  };
}

describe('canRenderHerd', () => {
  it('is true with WebGL, Plain Mode off and no reduced-motion request', () => {
    expect(canRenderHerd(environment())).toBe(true);
  });

  it('is false without WebGL', () => {
    expect(canRenderHerd(environment({ webgl: false }))).toBe(false);
  });

  it('is false in Plain Mode', () => {
    expect(canRenderHerd(environment({ plain: true }))).toBe(false);
  });

  it('is false when the Visitor prefers reduced motion', () => {
    expect(canRenderHerd(environment({ reducedMotion: true }))).toBe(false);
  });

  it('turns true again when Plain Mode is switched off', () => {
    const env = environment({ plain: true });
    expect(canRenderHerd(env)).toBe(false);
    delete env.root.dataset.plain;
    expect(canRenderHerd(env)).toBe(true);
  });
});

describe('detectWebGL', () => {
  it('is true when a WebGL 2 context is available', () => {
    const contexts: string[] = [];
    const found = detectWebGL(() => ({
      getContext: (id) => {
        contexts.push(id);
        return {};
      },
    }));
    expect(found).toBe(true);
    expect(contexts).toEqual(['webgl2']);
  });

  it('falls back to WebGL 1', () => {
    const found = detectWebGL(() => ({
      getContext: (id) => (id === 'webgl' ? {} : null),
    }));
    expect(found).toBe(true);
  });

  it('releases the probe context', () => {
    let lost = false;
    detectWebGL(() => ({
      getContext: () => ({
        getExtension: () => ({
          loseContext: () => {
            lost = true;
          },
        }),
      }),
    }));
    expect(lost).toBe(true);
  });

  it('is false when no context can be created', () => {
    expect(detectWebGL(() => ({ getContext: () => null }))).toBe(false);
  });

  it('is false when creating a context throws', () => {
    const found = detectWebGL(() => ({
      getContext: () => {
        throw new Error('blocked');
      },
    }));
    expect(found).toBe(false);
  });
});
