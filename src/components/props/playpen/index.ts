import type { CagePropDefinition } from '../../stage/contracts';
import { DEFAULT_FRAMING } from '../../stage/framing';
import TunnelAndBall from './TunnelAndBall';

export default { id: 'interests', Component: TunnelAndBall, framing: DEFAULT_FRAMING } satisfies CagePropDefinition;
