import { MathUtils } from 'three';

/** Mochi's skin as math, in model units: +z is the nose, +y is up. */
export const HEAD_PIVOT: readonly [number, number, number] = [0, 1.511, 0.986];

export const power = (x: number, k: number) => Math.sign(x) * Math.abs(x) ** k;
export const blend = (x: number, width: number) => MathUtils.smoothstep(x, -width, width);

const cheek = (x: number, y: number) => 0.126 * Math.exp(-((x / 0.48) ** 2 + ((y + 0.278) / 0.33) ** 2));
const headWidth = (y: number) => 0.957 * (1 - 0.155 * y);
const headRadius = (x: number, y: number) => Math.abs(x / headWidth(y)) ** (2 / 0.932) + Math.abs(y / 0.89) ** (2 / 0.932);

/** How far forward the face is at a point, relative to the head pivot. */
export function faceDepth(x: number, y: number): number {
  return 0.887 * Math.max(0, 1 - headRadius(x, y)) ** 0.466 + cheek(x, y);
}

/** Belly and four tapered legs, as a signed distance. */
function lowerBody(x: number, y: number, z: number): number {
  const q = power((z + 0.22) / 1.535, 1 / 0.91);
  const a = (Math.abs(x) / (1.012 - 0.086 * q)) ** (2 / 0.94);
  const b = Math.abs((y - 0.983 - 0.035 * q) / 0.921) ** (2 / 0.88);
  const belly = 0.95 * (Math.sqrt(a + b + q * q) - 1);
  if (y > 0.95 || Math.abs(x) < 0.11 || Math.abs(z) < 0.19) return belly;
  const rear = z < 0;
  const t = MathUtils.clamp((y - 0.16) / 0.48, 0, 1);
  const dx = Math.abs(x) - (rear ? 0.548 : 0.514) + 0.065 * t;
  const dz = z - (rear ? -1.074 : 0.77) + (rear ? -0.018 : 0.118) * t;
  const leg = Math.sqrt(dx * dx + dz * dz * 0.78 + ((y - 0.337) * 0.58) ** 2) - (0.154 + 0.115 * t);
  const k = 0.195;
  const h = Math.max(k - Math.abs(belly - leg), 0);
  return Math.min(belly, leg) - (h * h) / (4 * k);
}

/** The whole skin: the head joined to the shoulders. Negative inside. */
export function field(x: number, y: number, z: number): number {
  const torso = lowerBody(x, y, z);
  if (z < -0.4 || y < 0.28) return torso;
  const dy = y - HEAD_PIVOT[1];
  const dz = z - HEAD_PIVOT[2];
  const front = dz - cheek(x, dy) * blend(dz - 0.27, 0.23);
  const skull = 0.9 * ((headRadius(x, dy) + Math.abs(front / 0.887) ** (2 / 0.932)) ** 0.466 - 1);
  const k = 0.129 + 0.405 * blend(dy + 0.175, 0.48);
  const h = Math.max(k - Math.abs(torso - skull), 0);
  return Math.min(torso, skull) - (h * h) / (4 * k);
}
