import { describe, it, expect } from 'vitest';
import { placeholderState } from './PlaceholderHerd';

describe('placeholderState', () => {
  it('is still under reduced motion, even when the Herd is in view', () => {
    expect(placeholderState(false, false, false)).toBe('still');
    expect(placeholderState(false, true, true)).toBe('still');
  });

  it('is lingering once Wheek at Me is in view', () => {
    expect(placeholderState(true, true, false)).toBe('lingering');
  });

  it('stays lingering after the Herd has arrived, even when out of view', () => {
    expect(placeholderState(true, false, true)).toBe('lingering');
  });

  it('is away before Wheek at Me has ever been in view', () => {
    expect(placeholderState(true, false, false)).toBe('away');
  });
});
