import { ConeGeometry, TorusGeometry } from 'three';
import { Ball, Group, Part, tube, type Vec3 } from './kit';

const COAT = '#eda556';
const STRIPE = '#c9742c';
const CREAM = '#fff3dc';

const ear = new ConeGeometry(0.085, 0.15, 18);
const lid = new TorusGeometry(0.034, 0.009, 8, 14, Math.PI);
const stripe = new TorusGeometry(1, 0.05, 8, 24, Math.PI * 0.62);
const tail = tube([[-0.4, 0.13, 0.05], [-0.42, 0.1, 0.26], [-0.26, 0.09, 0.44], [-0.02, 0.1, 0.5], [0.16, 0.11, 0.46]], 0.065);

/** A cat curled up asleep, facing +z. About 1 wide. */
export default function Cat({ at, turn, scale }: { at?: Vec3; turn?: Vec3; scale?: number }) {
  return (
    <Group at={at} turn={turn} scale={scale}>
      <Ball r={0.46} scale={[1, 0.62, 0.84]} at={[0, 0.26, 0]} color={COAT} roughness={0.6} />
      <Ball r={0.27} scale={[1, 0.85, 1]} at={[-0.24, 0.24, 0.12]} color={COAT} roughness={0.6} />
      {[-0.26, -0.1, 0.06].map((x) => {
        const girth = Math.sqrt(1 - (x / 0.46) ** 2);
        return (
          <Group key={x} at={[x, 0.26, 0]} turn={[0, Math.PI / 2, 0]} scale={[0.386 * girth, 0.285 * girth, 0.5]}>
            <Part geometry={stripe} turn={[0, 0, Math.PI * 0.19]} color={STRIPE} roughness={0.6} />
          </Group>
        );
      })}
      <Part geometry={tail} color={COAT} roughness={0.6} />
      <Ball r={0.075} at={[0.17, 0.11, 0.46]} color={CREAM} roughness={0.6} />
      {/* The head rests on its paws. */}
      <Group at={[0.24, 0.27, 0.3]} turn={[0.1, 0.12, -0.1]}>
        <Ball r={0.235} scale={[1.08, 0.9, 0.92]} color={COAT} roughness={0.6} />
        {[-1, 1].map((side) => (
          <Group key={side}>
            <Part geometry={ear} at={[side * 0.145, 0.215, 0]} turn={[0, 0, -side * 0.32]} color={COAT} roughness={0.6} />
            <Part geometry={ear} at={[side * 0.142, 0.2, 0.035]} turn={[0, 0, -side * 0.32]} scale={0.66} color="#f7b9a8" roughness={0.6} />
            <Part geometry={lid} at={[side * 0.098, 0.028, 0.196]} turn={[0, side * 0.42, Math.PI]} color="#5a3a30" />
            <Ball r={0.058} scale={[1.05, 0.8, 0.7]} at={[side * 0.042, -0.065, 0.2]} color={CREAM} roughness={0.6} />
          </Group>
        ))}
        <Ball r={0.022} scale={[1.3, 0.9, 0.8]} at={[0, -0.025, 0.232]} color="#e2737a" />
        {[-0.06, 0, 0.06].map((x) => (
          <Ball key={x} r={0.03} scale={[0.5, 1.5, 0.6]} at={[x, 0.155 - Math.abs(x) * 0.3, 0.148]} turn={[-0.65, 0, -x * 3]} color={STRIPE} roughness={0.6} />
        ))}
      </Group>
      <Ball r={0.085} scale={[1.4, 0.7, 1]} at={[0.38, 0.09, 0.42]} color={CREAM} roughness={0.6} />
    </Group>
  );
}
