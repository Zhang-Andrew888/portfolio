import { useEffect, useMemo } from 'react';
import type { Role } from '../../../content/schemas';
import { Box, Group, Rod } from '../models/kit';
import type { Selection } from '../room/items';
import { reading } from '../room/reading';
import { timetable, timetableRow } from '../room/textures';
import { IRON } from '../models/station-look';

const SIZE = [3, 2.6] as const;
const [WIDTH, HEIGHT] = SIZE;
const GOLD = '#ffd25e';
/** Fixed to the left wall by one edge and swung out toward the visitor. A narrow screen has no room there, so it hangs above the train. */
const PLACE = {
  wide: { at: [-4.05, 2.95, -2.8], turn: 0.5 },
  narrow: { at: [0, 3.62, -2.4], turn: 0 },
} as const;

/** Every role at once. Clicking a row opens it. */
export default function DeparturesBoard({ roles, narrow, ...selection }: Selection & { roles: Role[]; narrow: boolean }) {
  const face = useMemo(
    () => timetable('Departures', roles.map(({ role, organization, period }) => ({ name: role, detail: `${organization}, ${period}` })), SIZE),
    [roles],
  );
  useEffect(() => () => face.dispose(), [face]);
  const { at, turn } = PLACE[narrow ? 'narrow' : 'wide'];
  return (
    <Group at={at} turn={[0, turn, 0]}>
      <Box size={[WIDTH + 0.2, HEIGHT + 0.2, 0.14]} color={IRON} />
      <mesh position={[0, 0, 0.08]}>
        <planeGeometry args={[WIDTH, HEIGHT]} />
        <meshBasicMaterial map={face} toneMapped={false} />
      </mesh>
      {roles.map(({ id }, i) => {
        const { y, height } = timetableRow(i, roles.length, HEIGHT);
        const lit = selection.open === id ? 0.3 : selection.focus === id ? 0.16 : 0;
        return (
          <mesh key={id} position={[0, y, 0.09]} {...reading(id, selection)}>
            <planeGeometry args={[WIDTH - 0.12, height]} />
            <meshBasicMaterial color={GOLD} transparent opacity={lit} depthWrite={false} toneMapped={false} />
          </mesh>
        );
      })}
      {narrow &&
        [-1, 1].map((side) => <Rod key={side} r={0.04} h={1.4} at={[side * WIDTH * 0.4, HEIGHT / 2 + 0.8, 0]} color={IRON} />)}
    </Group>
  );
}
