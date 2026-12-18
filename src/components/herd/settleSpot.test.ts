import { describe, expect, it } from 'vitest';
import { PLACES } from '../../data/places';
import { piggieForPlace, settleSpot } from './settleSpot';

describe('Herd settling spots', () => {
  it('keeps each Piggie outside the reserved content column at phone and desktop widths', () => {
    for (const width of [375, 1280]) {
      const viewport = { width, height: 800 };
      const columnWidth = Math.min(576, width - 32);
      const content = { left: (width - columnWidth) / 2, right: (width + columnWidth) / 2 };
      for (const place of PLACES) {
        const spot = settleSpot({ left: 0, right: width, top: 100, bottom: 700 }, viewport, columnWidth);
        expect(spot.visible ? spot.right <= content.left || spot.left >= content.right : spot.left === spot.right).toBe(true);
        expect(spot.right).toBeLessThanOrEqual(width);
        expect(spot.bottom).toBeLessThanOrEqual(800);
        expect(place.id).toBeTruthy();
      }
    }
  });

  it('alternates Piggies across Places', () => {
    expect(PLACES.map((_, index) => piggieForPlace(index))).toEqual([0, 1, 0, 1, 0, 1]);
  });
});
