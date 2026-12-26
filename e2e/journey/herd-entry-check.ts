import { expect, it } from 'vitest';
import Herd, { CageFloorHerd } from '../../src/components/herd';

it('registers CageFloorHerd as the Herd entry', () => {
  expect(Herd).toBe(CageFloorHerd);
  expect(CageFloorHerd).toBeTypeOf('function');
});
