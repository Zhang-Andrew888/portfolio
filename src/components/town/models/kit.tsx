import { useLayoutEffect, useRef, type ReactNode } from 'react';
import {
  CatmullRomCurve3,
  Color,
  CylinderGeometry,
  ExtrudeGeometry,
  InstancedMesh,
  MeshStandardMaterial,
  type Material,
  Object3D,
  Shape,
  SphereGeometry,
  TubeGeometry,
  Vector3,
  type BufferGeometry,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export type Vec3 = readonly [number, number, number];

const geometries = new Map<string, BufferGeometry>();
const materials = new Map<string, MeshStandardMaterial>();

function cached<T>(map: Map<string, T>, key: string, make: () => T): T {
  let value = map.get(key);
  if (!value) map.set(key, (value = make()));
  return value;
}

/** Glossy toy paint. */
export function paint(color: string, roughness = 0.42): MeshStandardMaterial {
  return cached(materials, `${color}:${roughness}`, () => new MeshStandardMaterial({ color, roughness }));
}

export function roundedBox([w, h, d]: Vec3, radius = 0.06): BufferGeometry {
  const r = Math.min(radius, w / 2.01, h / 2.01, d / 2.01);
  return cached(geometries, `box:${w}:${h}:${d}:${r}`, () => new RoundedBoxGeometry(w, h, d, 3, r));
}

export function sphere(): BufferGeometry {
  return cached(geometries, 'sphere', () => new SphereGeometry(1, 24, 18));
}

export function cylinder(top: number, bottom: number, height: number, sides = 24): BufferGeometry {
  return cached(geometries, `cyl:${top}:${bottom}:${height}:${sides}`, () => new CylinderGeometry(top, bottom, height, sides));
}

/** A flat shape pushed out by `depth` with softened edges, centred on z. The edges add `soft` to the front and back. */
export function extruded(key: string, depth: number, draw: (shape: Shape) => void, soft = 0.03): BufferGeometry {
  return cached(geometries, `ex:${key}:${depth}:${soft}`, () => {
    const shape = new Shape();
    draw(shape);
    const geometry = new ExtrudeGeometry(shape, {
      depth,
      bevelThickness: soft,
      bevelSize: soft,
      bevelOffset: -soft,
      bevelSegments: 3,
      curveSegments: 24,
    });
    geometry.translate(0, 0, -depth / 2);
    return geometry;
  });
}

/** A rectangle with a round top, standing on y = 0. */
export function arch(width: number, height: number, depth: number): BufferGeometry {
  return extruded(`arch:${width}:${height}`, depth, (shape) => {
    const half = width / 2;
    shape.moveTo(-half, 0);
    shape.lineTo(half, 0);
    shape.lineTo(half, height - half);
    shape.absarc(0, height - half, half, 0, Math.PI, false);
    shape.lineTo(-half, 0);
  });
}

/** A round cord through the points. Not cached, so make it once, outside a component. */
export const tube = (points: readonly Vec3[], radius: number, steps = 40, sides = 10) =>
  new TubeGeometry(new CatmullRomCurve3(points.map((point) => new Vector3(...point))), steps, radius, sides);

interface PartProps {
  at?: Vec3;
  turn?: Vec3;
  scale?: Vec3 | number;
}

export function Part({
  geometry,
  color,
  roughness,
  at,
  turn,
  scale,
}: PartProps & { geometry: BufferGeometry; color: string; roughness?: number }) {
  return (
    <mesh
      geometry={geometry}
      material={paint(color, roughness)}
      position={at as [number, number, number]}
      rotation={turn as [number, number, number]}
      scale={scale as [number, number, number]}
      castShadow
      receiveShadow
    />
  );
}

export function Box({ size, radius, ...rest }: PartProps & { size: Vec3; radius?: number; color: string; roughness?: number }) {
  return <Part geometry={roundedBox(size, radius)} {...rest} />;
}

export function Ball({ r, scale = [1, 1, 1], ...rest }: Omit<PartProps, 'scale'> & { r: number; scale?: Vec3; color: string; roughness?: number }) {
  const [x, y, z] = scale;
  return <Part geometry={sphere()} scale={[r * x, r * y, r * z]} {...rest} />;
}

export function Rod({ r, top = r, h, sides, ...rest }: PartProps & { r: number; top?: number; h: number; sides?: number; color: string; roughness?: number }) {
  return <Part geometry={cylinder(top, r, h, sides)} {...rest} />;
}

export function Group({ at, turn, scale, children }: PartProps & { children: ReactNode }) {
  return (
    <group
      position={at as [number, number, number]}
      rotation={turn as [number, number, number]}
      scale={scale as [number, number, number]}
    >
      {children}
    </group>
  );
}

export interface Placement {
  at: Vec3;
  turn?: Vec3;
  scale?: Vec3;
  color: string;
}

/** Many copies of one shape in a single draw call. */
export function Scatter({
  geometry,
  items,
  roughness = 0.45,
  material = paint('#ffffff', roughness),
}: {
  geometry: BufferGeometry;
  items: Placement[];
  roughness?: number;
  material?: Material;
}) {
  const ref = useRef<InstancedMesh>(null);

  useLayoutEffect(() => {
    const mesh = ref.current!;
    const dummy = new Object3D();
    const color = new Color();
    items.forEach((item, index) => {
      dummy.position.set(...item.at);
      dummy.rotation.set(...(item.turn ?? [0, 0, 0]));
      dummy.scale.set(...(item.scale ?? [1, 1, 1]));
      dummy.updateMatrix();
      mesh.setMatrixAt(index, dummy.matrix);
      mesh.setColorAt(index, color.set(item.color));
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [items]);

  return <instancedMesh ref={ref} args={[geometry, material, items.length]} castShadow receiveShadow />;
}
