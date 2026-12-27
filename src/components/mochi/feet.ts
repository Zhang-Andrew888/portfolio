import { Color, MathUtils, Vector3, type Object3D } from 'three';
import { sculpted } from './geometry';
import { matte } from './materials';
import { ball, group, mesh, shadow } from './parts';

const ease = MathUtils.smoothstep;
const { sin, PI } = Math;

/** Model units the body covers in one full gait cycle. */
export const STRIDE = 0.66;

const PAW_PINK = 0xf2b39e;
/** Seconds a paw print stays on the bedding. */
const PRINT_SECONDS = 7;

export interface Gait {
  /** Position in the gait cycle, 0 to 1. */
  phase: number;
  /** 0 standing, 1 walking. */
  strength: number;
  /** Radians per second the Piggie is turning. */
  turnRate: number;
  /** Sideways weight shift and bounce already applied to the body. */
  sway: number;
  bounce: number;
}

export interface Feet {
  tint(skin: string): void;
  /** Places the paws and their shadows; `offsets` receives how far each furry leg must follow. */
  step(gait: Gait, offsets: Vector3[], print: (x: number, z: number, side: number) => void): void;
}

/** Separate toes with a knuckle, a soft pad and a curved, tapering nail. */
export function buildFeet(pig: Object3D): Feet {
  const pad = matte(PAW_PINK);
  const nail = matte(0xffefd7, 0.48);

  const paws = [-1, 1].flatMap((s) => [false, true].map((back) => {
    const z = back ? -1.074 : 0.77;
    const x = s * (back ? 0.548 : 0.514);
    const foot = group(pig, x, 0.066, z);
    const count = back ? 3 : 4;
    ball(foot, pad, 0, 0.015, 0.019, back ? 0.128 : 0.14, 0.078, back ? 0.167 : 0.138).rotation.x = 0.15;
    const toes = Array.from({ length: count }, (_, i) => {
      const offset = i - (count - 1) / 2;
      const toe = group(foot, offset * (back ? 0.086 : 0.073), -0.017, (back ? 0.116 : 0.091) - 0.017 * Math.abs(offset));
      toe.rotation.y = offset * (back ? 0.22 : 0.178);
      const length = (back ? 0.206 : 0.171) - 0.023 * Math.abs(offset);
      const width = back ? 0.047 : 0.042;
      ball(toe, pad, 0, 0.009, 0.031, width * 1.08, 0.052, 0.082);
      ball(toe, pad, 0, -0.006, length * 0.59, width, 0.042, length * 0.53);
      mesh(toe, sculpted((a, b, c) => {
        const u = (c + 1) / 2;
        const r = 0.027 * (1 - 0.76 * u);
        return new Vector3(a * r, 0.011 + b * r + 0.023 * u - 0.046 * u * u, length - 0.026 + 0.095 * u);
      }, () => new Color(0xffffff), 12), nail);
      return toe;
    });
    const contact = shadow(pig, x, z + 0.08, 0.59, 0.79, 0.4);
    foot.rotation.y = s * (back ? 0.09 : 0.145);
    return { foot, contact, toes, x, z, s, back, previous: 0 };
  }));

  return {
    tint(skin) {
      pad.color.set(PAW_PINK).multiply(new Color(skin));
      nail.color.set(new Color(skin).equals(new Color(0xffffff)) ? 0xffefd7 : 0xc5af99);
    },
    step({ phase, strength, turnRate, sway, bounce }, offsets, print) {
      paws.forEach((paw, i) => {
        const { foot, contact, toes, x, z, s, back } = paw;
        const p = (phase + (s > 0 ? 0.5 : 0) + (back ? 0.42 : 0)) % 1;
        const swing = Math.max(0, (p - 0.59) / 0.41);
        const lift = 0.108 * sin(PI * swing) ** 2 * strength;
        const slide = (0.295 - p + ease(swing, 0, 1)) * strength;
        const spin = turnRate * 0.37;
        const forward = (STRIDE - x * spin) * slide;
        const spread = (s * 0.018 * lift) / 0.108 + z * spin * slide;
        foot.position.set(x + spread, 0.066 + lift, z + forward);
        foot.rotation.x = 0.19 * sin(2 * PI * swing) * sin(PI * swing) * strength;
        for (const toe of toes) toe.rotation.x = (0.19 * lift) / 0.108;
        offsets[i].set(spread - sway, lift - bounce, forward);
        contact.position.x = x + spread;
        contact.position.z = z + 0.08 + forward;
        contact.material.opacity = 0.4 - 2.3 * lift;
        if (back && paw.previous > 0.68 && p < 0.32 && strength > 0.5) print(x + spread, z + forward + 0.05, s);
        paw.previous = p;
      });
    },
  };
}

/** Short-lived hind paw prints that stay where they were left on the bedding. */
export function buildPrints(parent: Object3D) {
  const marks = Array.from({ length: 8 }, () => {
    const stamp = group(parent);
    const ink = matte(0x7186a4);
    ink.transparent = true;
    ink.depthWrite = false;
    ball(stamp, ink, 0, 0, 0, 0.107, 0.001, 0.135);
    for (let j = -1; j <= 1; j++) ball(stamp, ink, j * 0.093, 0, 0.186 - 0.027 * Math.abs(j), 0.036, 0.001, 0.063);
    stamp.visible = false;
    return { stamp, ink, age: 0 };
  });
  let next = 0;

  return {
    add(position: Vector3, heading: number, scale: number) {
      const mark = marks[next++ % marks.length];
      mark.age = 0;
      mark.stamp.visible = true;
      mark.ink.opacity = 0.28;
      mark.stamp.position.copy(position);
      mark.stamp.rotation.y = heading;
      mark.stamp.scale.setScalar(scale);
    },
    fade(seconds: number) {
      for (const mark of marks) {
        if (!mark.stamp.visible) continue;
        mark.age += seconds;
        mark.ink.opacity = 0.28 * (1 - ease(mark.age, 2.5, PRINT_SECONDS));
        mark.stamp.visible = mark.age < PRINT_SECONDS;
      }
    },
    clear() {
      for (const mark of marks) mark.stamp.visible = false;
    },
  };
}
