import {
  CatmullRomCurve3, DataTexture, Group, LinearFilter, Mesh, MeshBasicMaterial, PlaneGeometry,
  SphereGeometry, TubeGeometry, Vector3, type BufferGeometry, type Material, type Object3D,
} from 'three';

/** Shared by every ball-shaped part, so it outlives any one Piggie. */
export const SPHERE = new SphereGeometry(1, 24, 16);

export function group(parent: Object3D, x = 0, y = 0, z = 0): Group {
  const next = new Group();
  next.position.set(x, y, z);
  parent.add(next);
  return next;
}

export function mesh(parent: Object3D, geometry: BufferGeometry, material: Material, x = 0, y = 0, z = 0): Mesh {
  const next = new Mesh(geometry, material);
  next.position.set(x, y, z);
  parent.add(next);
  return next;
}

export function ball(parent: Object3D, material: Material, x: number, y: number, z: number, a: number, b = a, c = a): Mesh {
  const next = mesh(parent, SPHERE, material, x, y, z);
  next.scale.set(a, b, c);
  return next;
}

export function tube(
  parent: Object3D, material: Material, radius: number, points: Vector3[], segments = 24,
): Mesh {
  return mesh(parent, new TubeGeometry(new CatmullRomCurve3(points), segments, radius, 8), material);
}

/** Opacity along the radius of a soft contact shadow. */
const FALLOFF = [[0, 1], [0.45, 0.72], [0.75, 0.24], [1, 0]] as const;
const TEXELS = 64;

function falloffTexture(): DataTexture {
  const data = new Uint8Array(TEXELS * TEXELS * 4);
  for (let i = 0; i < TEXELS * TEXELS; i++) {
    const x = ((i % TEXELS) + 0.5) / TEXELS;
    const y = (Math.floor(i / TEXELS) + 0.5) / TEXELS;
    const radius = Math.min(1, 2 * Math.hypot(x - 0.5, y - 0.5));
    const end = FALLOFF.findIndex(([stop]) => stop >= radius) || 1;
    const [from, to] = [FALLOFF[end - 1], FALLOFF[end]];
    const alpha = from[1] + ((to[1] - from[1]) * (radius - from[0])) / (to[0] - from[0]);
    data.set([55, 64, 88, Math.round(alpha * 255)], i * 4);
  }
  const texture = new DataTexture(data, TEXELS, TEXELS);
  texture.magFilter = LinearFilter;
  texture.minFilter = LinearFilter;
  texture.colorSpace = 'srgb';
  texture.needsUpdate = true;
  return texture;
}

/** A soft blob lying on the bedding, `width` by `length`. */
export function shadow(parent: Object3D, x: number, z: number, width: number, length: number, opacity: number): Mesh<PlaneGeometry, MeshBasicMaterial> {
  const material = new MeshBasicMaterial({ map: falloffTexture(), transparent: true, opacity, depthWrite: false });
  const next = new Mesh(new PlaneGeometry(width, length), material);
  next.position.set(x, 0.008, z);
  next.rotation.x = -Math.PI / 2;
  parent.add(next);
  return next;
}
