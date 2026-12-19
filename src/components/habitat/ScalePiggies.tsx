import type { Footprint } from './contracts';
import { BODY_RADII, HEAD_POSITION, HEAD_RADII } from '../herd/coat';

// Two coats, so the proxies read as a pair and not as part of the furnishings.
const COATS = ['#b98a5e', '#e8dcc4'] as const;
const EYE = '#2b1d12';

/** Provisional: sized so a guinea pig fits the hideaway's doorway with room to spare. Judged at the blockout review. */
const PROXY_SCALE = 0.45;
/** Half the side of the floor square one proxy takes up, whichever way it faces. */
const PROXY_RADIUS = 0.6;

export interface ScaleProxy {
  id: string;
  x: number;
  z: number;
  /** Turns about the vertical axis; 0 faces +X. */
  rotationY: number;
}

/** Two static scale references, waiting in Wheek at Me. They never move and are not the Herd. */
export const PROXIES: readonly ScaleProxy[] = [
  { id: 'scale-a', x: 2.4, z: 2, rotationY: 0.3 },
  { id: 'scale-b', x: 3.4, z: 3.7, rotationY: Math.PI - 0.5 },
];

export function proxyFootprint({ x, z }: ScaleProxy): Footprint {
  return { minX: x - PROXY_RADIUS, maxX: x + PROXY_RADIUS, minZ: z - PROXY_RADIUS, maxZ: z + PROXY_RADIUS };
}

function Blob({ radii, position, color }: { radii: readonly [number, number, number]; position: [number, number, number]; color: string }) {
  return (
    <mesh position={position} scale={[...radii]}>
      <icosahedronGeometry args={[1, 1]} />
      <meshStandardMaterial color={color} flatShading />
    </mesh>
  );
}

/** A guinea pig's body and head, with eyes and ears. Decoration for judging scale: it has no behavior. */
function Proxy({ proxy, color }: { proxy: ScaleProxy; color: string }) {
  const [headX, headY] = HEAD_POSITION;
  return (
    <group
      position={[proxy.x, BODY_RADII[1] * PROXY_SCALE, proxy.z]}
      rotation={[0, proxy.rotationY, 0]}
      scale={PROXY_SCALE}
    >
      <Blob radii={BODY_RADII} position={[0, 0, 0]} color={color} />
      <Blob radii={HEAD_RADII} position={[headX, headY, 0]} color={color} />
      {([-1, 1] as const).map((side) => (
        <group key={side}>
          <Blob radii={[0.06, 0.06, 0.06]} position={[headX - 0.16, headY + 0.1, side * 0.28]} color={EYE} />
          <Blob radii={[0.1, 0.17, 0.13]} position={[headX - 0.54, headY + 0.38, side * 0.2]} color={color} />
        </group>
      ))}
    </group>
  );
}

export default function ScalePiggies() {
  return (
    <group>
      {PROXIES.map((proxy, index) => (
        <Proxy key={proxy.id} proxy={proxy} color={COATS[index % COATS.length]} />
      ))}
    </group>
  );
}
