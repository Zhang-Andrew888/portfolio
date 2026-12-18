import { describe, it, expect } from 'vitest';
import { shouldRunMotion, isPlainMode, type MotionEnvironment } from './motion';

function environment(plain: boolean, reducedMotion: boolean): MotionEnvironment {
  return {
    root: { dataset: plain ? { plain: 'true' } : {} },
    matchMedia: (query) => ({ matches: reducedMotion && query.includes('prefers-reduced-motion') }),
  };
}

describe('shouldRunMotion', () => {
  it('runs motion when Plain Mode is off and reduced motion is not requested', () => {
    expect(shouldRunMotion(environment(false, false))).toBe(true);
  });

  it('does not run motion in Plain Mode', () => {
    expect(shouldRunMotion(environment(true, false))).toBe(false);
  });

  it('does not run motion when the Visitor prefers reduced motion', () => {
    expect(shouldRunMotion(environment(false, true))).toBe(false);
  });

  it('does not run motion when both are set', () => {
    expect(shouldRunMotion(environment(true, true))).toBe(false);
  });
});

describe('isPlainMode', () => {
  it('reads data-plain from the page root', () => {
    expect(isPlainMode(environment(true, false))).toBe(true);
    expect(isPlainMode(environment(false, false))).toBe(false);
  });
});
