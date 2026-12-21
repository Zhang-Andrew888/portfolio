import type { CagePropDefinition } from '../../stage/contracts';
import { DEFAULT_FRAMING } from '../../stage/framing';
import HideyHouse from './HideyHouse';

export default { id: 'home', Component: HideyHouse, framing: DEFAULT_FRAMING } satisfies CagePropDefinition;
