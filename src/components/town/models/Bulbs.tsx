import { useMemo } from 'react';
import { MeshBasicMaterial, QuadraticBezierCurve3, TubeGeometry, Vector3 } from 'three';
import { Part, Scatter, sphere, type Placement, type Vec3 } from './kit';

const lit = new MeshBasicMaterial({ color: '#ffffff' });

/** A string of warm bulbs that hangs between two points. */
export default function Bulbs({ from, to, sag, count, size = 0.06 }: { from: Vec3; to: Vec3; sag: number; count: number; size?: number }) {
  const { cord, bulbs } = useMemo(() => {
    const [a, b] = [new Vector3(...from), new Vector3(...to)];
    const middle = a.clone().add(b).multiplyScalar(0.5);
    middle.y -= sag * 2;
    const curve = new QuadraticBezierCurve3(a, middle, b);
    return {
      cord: new TubeGeometry(curve, 28, size * 0.22, 6),
      bulbs: Array.from({ length: count }, (_, i): Placement => {
        const point = curve.getPoint((i + 0.5) / count);
        return { at: [point.x, point.y - size, point.z], scale: [size, size * 1.2, size], color: i % 2 ? '#ffe9a8' : '#ffd98a' };
      }),
    };
  }, [from, to, sag, count, size]);
  return (
    <group>
      <Part geometry={cord} color="#4a3328" />
      <Scatter geometry={sphere()} items={bulbs} material={lit} />
    </group>
  );
}
