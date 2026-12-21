import type { ComponentType } from 'react';
import type { HerdProps } from '../stage/contracts';
import CageFloorHerd from './CageFloorHerd';

export { default as CageFloorHerd } from './CageFloorHerd';

const Herd: ComponentType<HerdProps> = CageFloorHerd;

export default Herd;
