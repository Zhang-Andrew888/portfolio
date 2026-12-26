import type { CagePropDefinition } from '../../stage/contracts';
import { DEFAULT_FRAMING } from '../../stage/framing';
import HayRack from './HayRack';

export default { id: 'projects', Component: HayRack, framing: DEFAULT_FRAMING } satisfies CagePropDefinition;
