import { RoundedBox } from '@react-three/drei';
import { palette } from './palette';

/** Stands in for a Cage Prop until its lane lands: a softly rounded block filling the unit box, with no motion. */
export default function Placeholder() {
  return (
    <RoundedBox args={[1, 1, 1]} radius={0.12} smoothness={4} position={[0, 0.5, 0]}>
      <meshStandardMaterial color={palette.wood} />
    </RoundedBox>
  );
}
