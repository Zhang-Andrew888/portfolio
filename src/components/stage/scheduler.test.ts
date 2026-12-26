import { describe, expect, it } from 'vitest';
import { needsFrame } from './scheduler';

describe('needsFrame', () => {
  for (const popping of [false, true]) {
    for (const animatingOnScreen of [false, true]) {
      for (const motion of [false, true]) {
        for (const dirty of [false, true]) {
          it(`schedules popping=${popping}, animatingOnScreen=${animatingOnScreen}, motion=${motion}, dirty=${dirty}`, () => {
            expect(needsFrame({ popping, animatingOnScreen, motion, dirty })).toBe(
              dirty || (motion && (popping || animatingOnScreen)),
            );
          });
        }
      }
    }
  }
});
