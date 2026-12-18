import { describe, expect, it } from 'vitest';
import { PLACES } from '../../data/places';
import { piggieForPlace, settleSpot } from './settleSpot';

describe('Herd settling spots', () => {
  it('keeps the Piggie outside the measured content bounds for every Place at phone and desktop widths', () => {
    const contentByPlace = {
      hutch: { left: 80, right: 656 },
      about: { left: 48, right: 1232 },
      projects: { left: 48, right: 1232 },
      'education-skills': { left: 48, right: 1216 },
      interests: { left: 48, right: 1200 },
      contact: { left: 48, right: 900 },
    };
    for (const width of [375, 1280]) {
      const viewport = { width, height: 800 };
      for (const [index, place] of PLACES.entries()) {
        const section = { left: 0, right: width, top: 80 + index * 10, bottom: 760 };
        const measured = width < 768 ? { left: 16, right: width - 16 } : contentByPlace[place.id];
        const content = {
          left: width < 768 ? measured.left : measured.left * width / 1280,
          right: width < 768 ? measured.right : Math.min(width, measured.right * width / 1280),
          top: section.top + 64,
          bottom: section.bottom,
        };
        const spot = settleSpot(section, viewport, content);
        const intersectsContent = spot.left < content.right && spot.right > content.left && spot.top < content.bottom && spot.bottom > content.top;
        expect(intersectsContent).toBe(false);
        if (!spot.visible) expect(spot.left).toBe(spot.right);
        expect(spot.right).toBeLessThanOrEqual(width);
        expect(place.id).toBe(PLACES[index].id);
      }
    }
  });

  it('alternates Piggies across Places', () => {
    expect(PLACES.map((_, index) => piggieForPlace(index))).toEqual([0, 1, 0, 1, 0, 1]);
  });
});
