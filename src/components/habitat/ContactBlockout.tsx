import type { Footprint } from './contracts';
import { HabitatObject, useHabitatStage, WOOD } from './HabitatStageContext';

// The mailbox's own materials: a painted body, a darker slot and cream envelopes with a flap.
const BODY = '#7a3b3b';
const SLOT = '#2b1d12';
const PAPER = '#fbf1d8';
const FLAP = '#d9c79a';

/** How far in front of the mailbox stays open, for its door to swing and the envelopes to fan out later. */
const DOOR_CLEARANCE = 0.8;

type Vec3 = [number, number, number];

/** The floor in front of the mailbox, which faces into the cage along -X. */
export function mailboxDoorSpace(mailbox: Footprint): Footprint {
  return { ...mailbox, minX: mailbox.minX - DOOR_CLEARANCE, maxX: mailbox.minX };
}

function Box({ size, position, color }: { size: Vec3; position: Vec3; color: string }) {
  return (
    <mesh position={position}>
      <boxGeometry args={size} />
      <meshStandardMaterial color={color} />
    </mesh>
  );
}

/** A mailbox on a short plinth, backed by a board that clamps over the cage wall. Its door is painted on, so nothing opens yet. */
function Mailbox() {
  return (
    <HabitatObject id="contact:mailbox">
      <Box size={[1, 1.5, 0.06]} position={[0, 0.75, -0.43]} color={WOOD} />
      <Box size={[0.6, 0.55, 0.6]} position={[0, 0.275, -0.1]} color={WOOD} />
      <Box size={[0.8, 0.8, 0.8]} position={[0, 0.95, 0]} color={BODY} />
      <Box size={[0.86, 0.08, 0.86]} position={[0, 1.39, 0]} color={WOOD} />
      <Box size={[0.6, 0.4, 0.03]} position={[0, 0.78, 0.415]} color={WOOD} />
      <Box size={[0.56, 0.05, 0.02]} position={[0, 1, 0.41]} color={SLOT} />
    </HabitatObject>
  );
}

/** One envelope per contact link, poking out of the slot. Not a link: the HTML keeps the real ones. */
function Envelopes() {
  const { layout } = useHabitatStage();
  return (
    <>
      {layout.objects
        .filter((object) => object.area === 'contact' && object.id !== 'contact:mailbox')
        .map((object) => (
          <HabitatObject key={object.id} id={object.id}>
            <Box size={[0.12, 0.16, 0.012]} position={[0, 0.04, 0.43]} color={PAPER} />
            <Box size={[0.12, 0.04, 0.014]} position={[0, 0.1, 0.43]} color={FLAP} />
          </HabitatObject>
        ))}
    </>
  );
}

/** Front-right Wheek at Me: a mailbox against the right wall with an envelope per contact link. */
export default function ContactBlockout() {
  return (
    <group>
      <Mailbox />
      <Envelopes />
    </group>
  );
}
