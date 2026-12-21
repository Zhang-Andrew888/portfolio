import type { CagePropDefinition } from '../../stage/contracts';
import { DEFAULT_FRAMING } from '../../stage/framing';
import Mailbox from './Mailbox';

export default { id: 'contact', Component: Mailbox, framing: DEFAULT_FRAMING } satisfies CagePropDefinition;
