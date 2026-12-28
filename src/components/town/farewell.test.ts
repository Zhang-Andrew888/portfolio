import { describe, expect, it } from 'vitest';
import { farewellAt } from './farewell';
import { LENGTH } from './journey';

describe('farewellAt', () => {
  it('shows nothing up to the post office door', () => {
    for (let screens = 0; screens <= 17.5; screens += 0.1) {
      expect(farewellAt(screens / LENGTH)).toEqual({ golden: 0, letters: 0 });
    }
  });

  it('turns golden before any words', () => {
    expect(farewellAt(19.9 / LENGTH)).toEqual({ golden: 1, letters: 0 });
  });

  it('is complete before the page ends', () => {
    expect(farewellAt((LENGTH - 0.4) / LENGTH)).toEqual({ golden: 1, letters: 1 });
    expect(farewellAt(1)).toEqual({ golden: 1, letters: 1 });
  });
});
