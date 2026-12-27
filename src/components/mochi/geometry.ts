import { BufferAttribute, BufferGeometry, Color, Float32BufferAttribute, SphereGeometry, Vector3 } from 'three';
import { blend, field } from './shape';

export interface Detail {
  /** Size of a cell of the skin's sampling grid, in model units. */
  step: number;
  /** Number of hairs grown over the skin. */
  hairs: number;
}

/** The Cage Floor draws a Piggie about 150px long; finer than this cannot be seen there. */
export const SITE_DETAIL: Detail = { step: 0.056, hairs: 24_000 };

/** Hair count of the close-up model; fewer hairs are drawn wider to cover the same skin. */
const REFERENCE_HAIRS = 136_000;
const CREAM = new Color(0xfffaf5);

/** A sphere pushed into a shape, colored per vertex, with the UV seam smoothed shut. */
export function sculpted(
  shape: (x: number, y: number, z: number) => Vector3,
  paint: (point: Vector3) => Color,
  segments = 72,
): BufferGeometry {
  const geometry = new SphereGeometry(1, segments, segments / 2);
  const position = geometry.getAttribute('position');
  const colors: number[] = [];
  for (let i = 0; i < position.count; i++) {
    const point = shape(position.getX(i), position.getY(i), position.getZ(i));
    position.setXYZ(i, point.x, point.y, point.z);
    colors.push(...paint(point).toArray());
  }
  geometry.computeVertexNormals();
  const normal = geometry.getAttribute('normal');
  for (let i = 0; i <= segments / 2; i++) {
    const first = i * (segments + 1);
    const last = first + segments;
    const joined = new Vector3()
      .fromBufferAttribute(normal, first)
      .add(new Vector3().fromBufferAttribute(normal, last))
      .normalize();
    normal.setXYZ(first, joined.x, joined.y, joined.z);
    normal.setXYZ(last, joined.x, joined.y, joined.z);
  }
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3));
  return geometry;
}

/** Surface nets over the skin field: each cell straddling the skin gets one vertex. */
function skin(step: number): BufferGeometry {
  const origin = [-1.225, -0.1, -1.875];
  const [nx, ny, nz] = [2.45, 2.625, 3.975].map((span) => Math.ceil(span / step) + 1);
  const stride = [1, nx, nx * ny];
  const values = new Float32Array(nx * ny * nz);
  const ids = new Int32Array(values.length);
  const positions: number[] = [];
  const colors: number[] = [];
  const normals: number[] = [];
  const indices: number[] = [];
  const corners = [0, 1, nx, nx + 1];
  const offsets = [...corners, ...corners.map((i) => i + nx * ny)];
  const gradient = new Vector3();
  const color = new Color();

  for (let k = 0, i = 0; k < nz; k++) {
    for (let j = 0; j < ny; j++) {
      for (let l = 0; l < nx; l++, i++) {
        values[i] = field(origin[0] + l * step, origin[1] + j * step, origin[2] + k * step);
      }
    }
  }

  for (let k = 0; k < nz - 1; k++) {
    for (let j = 0; j < ny - 1; j++) {
      for (let l = 0; l < nx - 1; l++) {
        const i = l + j * nx + k * nx * ny;
        const inside = values[i] < 0;
        let m = 1;
        while (m < 8 && values[i + offsets[m]] < 0 === inside) m++;
        if (m === 8) continue;
        const v = [0, 0, 0];
        let hits = 0;
        for (let c = 0; c < 8; c++) {
          for (let d = 0; d < 3; d++) {
            if (c & (1 << d)) continue;
            const p = i + offsets[c];
            const a = values[p];
            const b = values[p + stride[d]];
            if (a < 0 === b < 0) continue;
            hits++;
            for (let u = 0; u < 3; u++) v[u] += (c >> u) & 1;
            v[d] += a / (a - b);
          }
        }
        const x = origin[0] + (l + v[0] / hits) * step;
        const y = origin[1] + (j + v[1] / hits) * step;
        const z = origin[2] + (k + v[2] / hits) * step;
        ids[i] = positions.length / 3;
        positions.push(x, y, z);
        const e = 0.003;
        gradient
          .set(
            field(x + e, y, z) - field(x - e, y, z),
            field(x, y + e, z) - field(x, y - e, z),
            field(x, y, z + e) - field(x, y, z - e),
          )
          .normalize();
        normals.push(gradient.x, gradient.y, gradient.z);
        const earShade = 0.39 * Math.exp(-(((Math.abs(x) - 0.849) / 0.193) ** 2 + ((y - 2.019) / 0.227) ** 2 + ((z - 1.18) / 0.37) ** 2));
        const chinShade = 0.115 * Math.exp(-(((y - 0.756) / 0.135) ** 2 + ((z - 1.12) / 0.366) ** 2));
        color.copy(CREAM).multiplyScalar(1 - earShade - chinShade);
        colors.push(color.r, color.g, color.b);
        for (let d = 0; d < 3; d++) {
          if (values[i + stride[d]] < 0 === inside) continue;
          const u = stride[(d + 1) % 3];
          const w = stride[(d + 2) % 3];
          const a = ids[i];
          const b = ids[i - u];
          const c = ids[i - u - w];
          const f = ids[i - w];
          if (inside) indices.push(a, b, c, a, c, f);
          else indices.push(a, f, c, a, c, b);
        }
      }
    }
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new Float32BufferAttribute(normals, 3));
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  return geometry;
}

/**
 * Grows tapered hairs over the skin. A strand samples its marking at its root (`rootPosition`),
 * even where it crosses a patch edge.
 */
function groom(surface: BufferGeometry, count: number): BufferGeometry {
  const faces = surface.getIndex()!.array;
  const base = surface.getAttribute('position').count;
  const total = base + 3 * count;
  const positions = new Float32Array(total * 3);
  const normals = new Float32Array(total * 3);
  const colors = new Float32Array(total * 3);
  const roots = new Float32Array(total * 3);
  const indices = new Uint32Array(faces.length + 3 * count);
  positions.set(surface.getAttribute('position').array);
  roots.set(surface.getAttribute('position').array);
  normals.set(surface.getAttribute('normal').array);
  colors.set(surface.getAttribute('color').array);
  indices.set(faces);
  const widening = Math.sqrt(REFERENCE_HAIRS / count);
  let seed = 808;
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const areas = new Float64Array(faces.length / 3);
  const a = new Vector3();
  const b = new Vector3();
  const c = new Vector3();
  let area = 0;
  for (let i = 0; i < faces.length; i += 3) {
    a.fromArray(positions, 3 * faces[i]);
    b.fromArray(positions, 3 * faces[i + 1]);
    c.fromArray(positions, 3 * faces[i + 2]);
    area += b.sub(a).cross(c.sub(a)).length();
    areas[i / 3] = area;
  }
  const root = new Vector3();
  const normal = new Vector3();
  const tangent = new Vector3();
  const side = new Vector3();
  const dye = new Vector3();
  const tip = new Vector3();
  const shading = new Vector3();

  for (let i = 0, triangle = 0; i < count; i++) {
    const target = (area * (i + random())) / count;
    while (areas[triangle] < target) triangle++;
    const u = Math.sqrt(random());
    const v = random() * u;
    root.setScalar(0);
    normal.setScalar(0);
    dye.setScalar(0);
    for (let j = 0; j < 3; j++) {
      const weight = j === 0 ? 1 - u : j === 1 ? u - v : v;
      const k = 3 * faces[triangle * 3 + j];
      root.addScaledVector(a.fromArray(positions, k), weight);
      normal.addScaledVector(a.fromArray(normals, k), weight);
      dye.addScaledVector(a.fromArray(colors, k), weight);
    }
    normal.normalize();
    const { x, y, z } = root;
    const muzzle = blend(z - 1.52, 0.34);
    const legs = 1 - blend(y - 0.37, 0.24);
    const eyeDistance = Math.hypot(Math.abs(x) - 0.441, y - 1.54);
    const trim = (1 - 0.57 * muzzle - 0.48 * legs) * (z > 1.48 ? 0.3 + 0.7 * blend(eyeDistance - 0.205, 0.116) : 1);
    // Lay hair away from the nose, back along the spine and down the flanks.
    const wave = 0.074 * Math.sin(11 * y + 6 * z) + 0.045 * Math.cos(14 * x - 7 * z);
    tangent.set(
      0.23 * x + wave + 0.28 * (random() - 0.5),
      -0.54 - 0.3 * Math.abs(x) + muzzle * (y - 1.21) * 2.7 + wave + 0.29 * (random() - 0.5),
      -1 + 0.85 * legs,
    );
    tangent.projectOnPlane(normal).normalize();
    side.crossVectors(normal, tangent).normalize();
    const guard = random() < 0.065;
    const length = trim * (0.034 + 0.046 * random()) * (guard ? 1.28 : 1);
    const height = length * (0.18 + 0.17 * random() + (guard ? 0.12 : 0));
    tip.copy(root).addScaledVector(tangent, length).addScaledVector(normal, height);
    shading.copy(normal).addScaledVector(side, (random() - 0.5) * 0.28).addScaledVector(tangent, -0.08).normalize();
    side
      .addScaledVector(normal, (random() - 0.5) * 0.8)
      .multiplyScalar((0.0028 + 0.0038 * random()) * widening * (guard ? 0.58 : 1) * Math.sqrt(trim));
    const tone = 0.77 + random() * 0.42;
    for (let j = 0; j < 3; j++) {
      const k = base + 3 * i + j;
      indices[faces.length + 3 * i + j] = k;
      root.toArray(roots, k * 3);
      if (j === 2) tip.toArray(positions, k * 3);
      else a.copy(root).addScaledVector(side, j ? -1 : 1).toArray(positions, k * 3);
      shading.toArray(normals, k * 3);
      a.copy(dye).multiplyScalar(tone * (j === 2 ? 1.29 : 0.81)).toArray(colors, k * 3);
    }
  }
  for (let i = 0; i < base * 3; i++) colors[i] *= 0.89;

  const coat = new BufferGeometry();
  coat.setAttribute('position', new BufferAttribute(positions, 3));
  coat.setAttribute('normal', new BufferAttribute(normals, 3));
  coat.setAttribute('color', new BufferAttribute(colors, 3));
  coat.setAttribute('rootPosition', new BufferAttribute(roots, 3));
  coat.setIndex(new BufferAttribute(indices, 1));
  return coat;
}

const furred = new Map<string, BufferGeometry>();

/** The furred body. Built once and shared by every Piggie: coats differ only in their materials. */
export function bodyGeometry({ step, hairs }: Detail): BufferGeometry {
  const key = `${step}:${hairs}`;
  let geometry = furred.get(key);
  if (!geometry) {
    const surface = skin(step);
    geometry = groom(surface, hairs);
    surface.dispose();
    furred.set(key, geometry);
  }
  return geometry;
}
