import { describe, it, expect } from 'vitest';
import { detectWebGL } from './webgl';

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
