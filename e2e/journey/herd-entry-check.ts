import { readdirSync } from 'node:fs';
import { expect, it } from 'vitest';
import Herd, { CageFloorHerd } from '../../src/components/herd';

it('registers CageFloorHerd as the Herd entry', () => {
  expect(Herd).toBe(CageFloorHerd);
  expect(CageFloorHerd).toBeTypeOf('function');
});

it('removes the retired Herd modules and their tests', () => {
  const retired = new Set([
    'trajectory', 'settleSpot', 'retarget', 'stage',
    'HerdLayer', 'HerdScene', 'canRenderHerd', 'useMotionAllowed',
  ]);
  const remaining = readdirSync(new URL('../../src/components/herd/', import.meta.url))
    .filter((name) => retired.has(name.split('.')[0]));
  expect(remaining).toEqual([]);
});
