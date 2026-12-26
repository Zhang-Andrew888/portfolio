import { describe, expect, it } from 'vitest';
import { popStep, popTransform } from './pop';
import type { PropState } from './contracts';

describe('Cage Prop pop-up', () => {
  it('rises over 0.6 seconds and sinks over 0.4 seconds', () => {
    expect(popStep('popping', 0, 0.3, true)).toEqual({ state: 'popping', progress: 0.5 });
    expect(popStep('popping', 0.5, 0.3, true)).toEqual({ state: 'shown', progress: 1 });
    expect(popStep('sinking', 1, 0.2, true)).toEqual({ state: 'sinking', progress: 0.5 });
    expect(popStep('sinking', 0.5, 0.2, true)).toEqual({ state: 'hidden', progress: 0 });
  });

  it('holds settled states and clamps time steps at the endpoints', () => {
    expect(popStep('hidden', 0, 1, true)).toEqual({ state: 'hidden', progress: 0 });
    expect(popStep('shown', 1, 1, true)).toEqual({ state: 'shown', progress: 1 });
    expect(popStep('popping', 0, 2, true)).toEqual({ state: 'shown', progress: 1 });
    expect(popStep('sinking', 1, 2, true)).toEqual({ state: 'hidden', progress: 0 });
    expect(popStep('popping', 0.5, -1, true).progress).toBe(0.5);
  });

  it('reverses in either direction from the current transform with no jump', () => {
    const rising = popStep('popping', 0, 0.24, true);
    const reversed = popStep('sinking', rising.progress, 0, true);
    expect(popTransform(reversed.progress)).toEqual(popTransform(rising.progress));
    const falling = popStep('sinking', reversed.progress, 0.04, true);
    expect(falling.progress).toBeCloseTo(0.3);
    const reversedAgain = popStep('popping', falling.progress, 0, true);
    expect(popTransform(reversedAgain.progress)).toEqual(popTransform(falling.progress));
    expect(popStep('popping', reversedAgain.progress, 0.06, true).progress).toBeCloseTo(0.4);
  });

  it.each<PropState>(['hidden', 'popping', 'shown', 'sinking'])(
    'skips motion from %s directly to its settled state', (state) => {
      const shown = state === 'popping' || state === 'shown';
      expect(popStep(state, 0.4, 0, false)).toEqual({
        state: shown ? 'shown' : 'hidden', progress: shown ? 1 : 0,
      });
    },
  );

  it('grows from below the Prop Slot, overshoots by at most 8%, and settles', () => {
    expect(popTransform(0)).toEqual({ scale: 0, lift: -1 });
    expect(popTransform(1)).toEqual({ scale: 1, lift: 0 });
    let maxScale = 0;
    for (let i = 0; i <= 1000; i++) {
      const { scale, lift } = popTransform(i / 1000);
      expect(scale).toBeGreaterThanOrEqual(0);
      expect(scale).toBeLessThanOrEqual(1.08);
      expect(lift).toBeGreaterThanOrEqual(-1);
      expect(lift).toBeLessThanOrEqual(0.08);
      maxScale = Math.max(maxScale, scale);
    }
    expect(maxScale).toBeGreaterThan(1);
  });
});
