import { useMemo } from 'react';
import { useThree } from '@react-three/fiber';
import type { Role } from '../../../content/schemas';
import LookAround from '../room/LookAround';
import RoomCanvas from '../room/RoomCanvas';
import type { Selection } from '../room/items';
import DeparturesBoard from './DeparturesBoard';
import Platform from './Platform';
import { RoleModel } from './RoleModels';
import Suitcase from './Suitcase';

/** The open suitcase is beside the card where there is room for both. Anywhere else, the view looks down to lift it above. */
const BESIDE = { wide: 0, narrow: 0.26 };
const ABOVE = { wide: 0.3, narrow: 0.26 };
/** How wide the screen must be, against its height, to fit them side by side. */
const SIDE_BY_SIDE = 1.55;
const SUITCASE = {
  wide: { at: [2.3, 0, 0], turn: -0.35 },
  narrow: { at: [0.25, 0, 0.3], turn: -0.25 },
} as const;

function Room({ roles, ...selection }: Selection & { roles: Role[] }) {
  const shape = useThree(({ size }) => size.width / size.height);
  const narrow = shape < 1;
  const contents = useMemo(() => roles.map(({ id }) => ({ id, model: <RoleModel id={id} /> })), [roles]);
  const { at, turn } = SUITCASE[narrow ? 'narrow' : 'wide'];
  return (
    <>
      <Platform narrow={narrow} />
      <LookAround gaze={selection.open === null ? undefined : at} dip={shape < SIDE_BY_SIDE ? ABOVE : BESIDE} />
      <DeparturesBoard roles={roles} narrow={narrow} {...selection} />
      <Suitcase contents={contents} at={at} turn={turn} {...selection} />
    </>
  );
}

export default function StationRoom({ onLost, ...props }: Selection & { roles: Role[]; onLost(): void }) {
  return (
    <RoomCanvas place="train-station" onLost={onLost} onOpen={props.onOpen}>
      <Room {...props} />
    </RoomCanvas>
  );
}
