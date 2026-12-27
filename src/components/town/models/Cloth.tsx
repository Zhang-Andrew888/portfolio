import { CanvasTexture, CylinderGeometry, MeshStandardMaterial, RepeatWrapping, SRGBColorSpace, type BufferGeometry } from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { Vec3 } from './kit';

/** Checks per unit of cloth. */
const CHECKS = 3.4;

/** Lays the check flat over a shape at one size, whichever way each side faces. */
function drape(geometry: BufferGeometry, round: number | null): BufferGeometry {
  const { position, normal, uv } = geometry.attributes;
  for (let i = 0; i < position.count; i += 1) {
    const [x, y, z] = [position.getX(i), position.getY(i), position.getZ(i)];
    const flat = Math.abs(normal.getY(i)) > 0.7;
    const side = Math.abs(normal.getX(i)) > Math.abs(normal.getZ(i));
    const u = flat ? x : round ? uv.getX(i) * Math.PI * 2 * round : side ? z : x;
    uv.setXY(i, u * CHECKS, (flat ? z : y) * CHECKS);
  }
  return geometry;
}

const geometries = new Map<string, BufferGeometry>();
const materials = new Map<string, MeshStandardMaterial>();

function gingham(color: string): MeshStandardMaterial {
  let material = materials.get(color);
  if (!material) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 64;
    const context = canvas.getContext('2d')!;
    context.fillStyle = '#fffaf0';
    context.fillRect(0, 0, 64, 64);
    context.fillStyle = color;
    context.globalAlpha = 0.55;
    context.fillRect(0, 0, 32, 64);
    context.fillRect(0, 0, 64, 32);
    const map = new CanvasTexture(canvas);
    map.wrapS = map.wrapT = RepeatWrapping;
    map.colorSpace = SRGBColorSpace;
    map.anisotropy = 8;
    material = new MeshStandardMaterial({ map, roughness: 0.75 });
    materials.set(color, material);
  }
  return material;
}

/** A checked tablecloth. `at` is the middle of its top. One size makes it round, and two make it square. */
export default function Cloth({ size, drop, at, color }: { size: readonly [number] | readonly [number, number]; drop: number; at: Vec3; color: string }) {
  const key = `${size.join('x')}:${drop}`;
  let geometry = geometries.get(key);
  if (!geometry) {
    const [width, depth] = size;
    geometry =
      depth === undefined
        ? drape(new CylinderGeometry(width, width * 1.05, drop, 40), width)
        : drape(new RoundedBoxGeometry(width, drop, depth, 3, 0.03), null);
    geometries.set(key, geometry);
  }
  return <mesh geometry={geometry} material={gingham(color)} position={[at[0], at[1] - drop / 2, at[2]]} castShadow receiveShadow />;
}
