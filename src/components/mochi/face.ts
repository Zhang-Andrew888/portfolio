import {
  BufferGeometry, Color, CubicBezierCurve3, DoubleSide, ExtrudeGeometry, Float32BufferAttribute,
  LatheGeometry, MathUtils, PlaneGeometry, Shape, Vector2, Vector3, type Object3D,
} from 'three';
import { sculpted } from './geometry';
import { eyeMaterial, matte, whiskerMaterial } from './materials';
import { ball, group, mesh, tube } from './parts';
import { blend, faceDepth, power } from './shape';

const V = (x: number, y: number, z: number) => new Vector3(x, y, z);
const ease = MathUtils.smoothstep;
const { sin, PI } = Math;

export interface Face {
  whiskerPixels: { value: number };
  whiskerUnit: { value: number };
  ears: ReturnType<typeof group>[];
  tintEars(left: string, right: string): void;
  /** `amount` 0 leaves the eyes open, 1 shuts them. */
  setEyes(amount: number): void;
  /** Sniffing nose, lips and whiskers. `lift` and `follow` are sniff strengths. */
  sniff(lift: number, follow: number, time: number, asleep: boolean): void;
  /** Poses the jaw for `seconds` into a bite, writing its offset into `jaw`; returns how open it is. */
  chew(seconds: number | null, withCarrot: boolean): number;
}

/** Quick bites alternate with smaller grinding strokes and a final chew. */
const STROKES = [0, 0.315, 0.596, 0.931, 1.206, 1.573, 1.86, 2.16, 2.487, 2.765, 3.086, 3.37];
const EATEN = [0, 0.11, 0.235, 0.33, 0.46, 0.56, 0.68, 0.79, 0.9, 1, 1, 1];
const BITES = [1, 0.83, 0.93, 0.76, 1, 0.81, 0.94, 0.86, 0.87, 0.68, 0.46];
export const CHEW_SECONDS = STROKES[STROKES.length - 1];

/** Each row sets the follicle, reach, rise, sweep and bow of one whisker. */
const FAN = [
  [0.222, -0.225, 0.779, 0.178, -0.141, 0.023],
  [0.283, -0.249, 0.819, 0.109, -0.236, 0.041],
  [0.199, -0.277, 0.705, 0.028, 0.032, 0.037],
  [0.268, -0.302, 0.862, -0.102, -0.134, 0.068],
  [0.218, -0.324, 0.724, -0.207, -0.032, 0.078],
  [0.187, -0.359, 0.53, -0.271, 0.036, 0.051],
];

const CENTER_LIP = -0.137;
const MUZZLE_Y = -0.254;

export function buildFace(head: Object3D, jaw: Vector3): Face {
  const fur = () => {
    const material = matte(0xffffff, 0.91);
    material.vertexColors = true;
    return material;
  };
  const ears: ReturnType<typeof group>[] = [];
  const flaps: ReturnType<typeof fur>[] = [];
  const eyes: { closed: { value: number }; eye: Object3D; lid: Object3D }[] = [];
  const lidMaterial = matte(0x241619);
  const browMaterial = matte(0x171922);

  for (const s of [-1, 1]) {
    const ear = group(head, s * 0.681, 0.584, 0.242);
    ears.push(ear);
    const material = fur();
    flaps.push(material);
    const flap = mesh(ear, sculpted((x, y, z) => {
      const u = power(x, 0.68);
      const v = power(y, 0.72);
      const k = (u + 1) / 2;
      // Arch from a narrow root, then turn the rounded tip down along the cheek.
      const fold = k * k;
      const span = 0.189 * v * (0.85 + 0.27 * k);
      return V(
        -0.074 + 0.624 * k - 0.073 * fold + 0.054 * v * k,
        span + 0.059 * sin(k * PI) - 0.309 * fold,
        -0.105 * k + 0.161 * power(z, 0.76) + 0.038 * v * v - 0.065 * v,
      );
    }, ({ y }) => new Color(0xf2b79c).lerp(new Color(0xffd9bc), blend(y, 0.25)), 40), material);
    flap.scale.x = s;

    const socket = group(head, s * 0.441, 0.03, faceDepth(0.441, 0.03) - 0.004);
    socket.rotation.y = s * 0.537;
    const glass = eyeMaterial();
    const eye = ball(socket, glass, 0, 0, 0.001, 0.137, 0.157, 0.089);
    const lid = tube(socket, lidMaterial, 0.012, [V(-0.13, 0.002, 0.012), V(0, -0.032, 0.035), V(0.13, 0.002, 0.012)]);
    lid.visible = false;
    eyes.push({ closed: glass.uniforms.closed, eye, lid });

    const brow = group(head, s * 0.488, 0.319, faceDepth(0.488, 0.319));
    brow.rotation.order = 'YXZ';
    brow.rotation.set(-0.38, s * 0.594, -s * 0.11);
    ball(brow, browMaterial, 0, 0, 0, 0.101, 0.039, 0.038);
  }

  const face = group(head, 0, MUZZLE_Y, faceDepth(0, MUZZLE_Y));

  // A small nose rig lets the upper lip follow the nose while the jaw stays put.
  const nose = group(face);
  mesh(nose, sculpted((x, y, z) => V(x * 0.103 * (1 + 0.37 * y), 0.068 * y, 0.059 * z + 0.022), () => new Color(0xf2bba1), 28), fur());
  const nostrilMaterial = matte(0xa56959);
  for (const s of [-1, 1]) {
    ball(nose, nostrilMaterial, s * 0.057, -0.009, 0.067, 0.017, 0.0068, 0.0045).rotation.set(0, s * 0.42, s * 0.44);
  }

  const whiskerPixels = { value: 1 };
  const whiskerUnit = { value: 1 };
  const whiskers = whiskerMaterial();
  whiskers.uniforms.pixelsPerUnit = whiskerPixels;
  whiskers.uniforms.unit = whiskerUnit;
  const hairs = [-1, 1].flatMap((s) => FAN.map(([x, y, reach, rise, sweep, bow], i) => {
    const points: number[] = [];
    const directions: number[] = [];
    const profiles: number[] = [];
    const indices: number[] = [];
    const root = V(s * x, y, faceDepth(x, y) - 0.007);
    const path = new CubicBezierCurve3(
      V(0, 0, 0),
      V(s * reach * 0.24, rise * 0.35 + bow, 0.117),
      V(s * reach * 0.69, rise * 0.79 + bow, 0.13 + sweep * 0.52),
      V(s * reach * (1 + s * 0.021 * Math.cos(i)), rise + 0.017 * sin(i * 3 + s), sweep),
    );
    for (let j = 0; j <= 28; j++) {
      const t = j / 28;
      for (const edge of [-1, 1]) {
        points.push(...path.getPoint(t).toArray());
        directions.push(...path.getTangent(t).toArray());
        profiles.push(edge, t, i === 1 || i === 4 ? 0.88 : -0.8);
      }
      if (j) indices.push(j * 2 - 2, j * 2 - 1, j * 2, j * 2, j * 2 - 1, j * 2 + 1);
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute(points, 3));
    geometry.setAttribute('tangentDir', new Float32BufferAttribute(directions, 3));
    geometry.setAttribute('profile', new Float32BufferAttribute(profiles, 3));
    geometry.setIndex(indices);
    const hair = mesh(head, geometry, whiskers, root.x, root.y, root.z);
    return { hair, root, s, i };
  }));

  // Curved lip contours sit on the muzzle. The closing stroke pulls the
  // lower lip sideways and drives the matching deformation of the furry chin.
  const mouth = group(face);
  const muzzlePoint = (x: number, y: number, offset: number) =>
    V(x, y, faceDepth(x, y + MUZZLE_Y) - face.position.z + offset);
  const contour = (color: number, radius: number, at: (t: number) => Vector3) =>
    tube(mouth, matte(color), radius, Array.from({ length: 13 }, (_, j) => at(j / 12)), 32);
  const upper = (t: number) => {
    const u = 2 * t - 1;
    return muzzlePoint(0.141 * u, CENTER_LIP - 0.017 * sin(PI * Math.abs(u)) + 0.006 * u * u, 0.016);
  };
  const cleft = contour(0x814b41, 0.007, (t) => muzzlePoint(0, -0.046 - 0.091 * t, 0.017 + 0.009 * (1 - t)));
  const lip = contour(0x562d29, 0.009, upper);
  const lower = contour(0xc78271, 0.012, (t) => {
    const point = upper(t);
    point.y -= 0.01 * sin(PI * t);
    point.z -= 0.007;
    return point;
  });
  const inside = new PlaneGeometry(1, 1, 40, 5);
  const cavityMaterial = matte(0x3d171b, 0.91);
  cavityMaterial.side = DoubleSide;
  const cavity = mesh(mouth, inside, cavityMaterial);
  cavity.frustumCulled = false;
  cavity.visible = false;
  const toothMaterial = fur();
  const teeth = [-1, 1].map((s) => mesh(mouth, sculpted(
    (x, y, z) => V(s * 0.022 + 0.021 * power(x, 0.55), 0.017 * power(y, 0.46), 0.009 * z),
    () => new Color(0xffefd6),
    16,
  ), toothMaterial));
  const chinPad = ball(mouth, matte(0xc78e7d), 0, 0, 0, 0.079, 0.021, 0.046);
  const rim = lower.geometry.getAttribute('position');
  const restRim = rim.array.slice();

  const moveMouth = (lift: number) => {
    const raise = 0.008 * lift;
    cleft.position.set(0, 0.013 * lift, 0.006 * lift);
    cleft.scale.y = 1 + 0.035 * lift;
    lip.position.set(0, raise, 0.004 * lift);
    const gap = raise - jaw.y;
    const middle = upper(0.5);
    chinPad.position.set(middle.x + jaw.x, middle.y + jaw.y - 0.019, middle.z + jaw.z - 0.049);
    chinPad.visible = gap > 0.005;
    chinPad.scale.y = 0.021 * ease(gap, 0.005, 0.053);
    cavity.visible = gap > 0.002;
    if (cavity.visible) {
      const position = inside.getAttribute('position');
      for (let i = 0; i <= 40; i++) {
        const point = upper(i / 40);
        const weight = sin((PI * i) / 40);
        for (let j = 0; j <= 5; j++) {
          const f = j / 5;
          position.setXYZ(
            i + 41 * j,
            point.x + jaw.x * f * weight,
            point.y + raise - (gap + 0.009) * weight * f,
            point.z + 0.003 * lift + (jaw.z - 0.009) * weight * f - 0.002,
          );
        }
      }
      position.needsUpdate = true;
    }
    for (let i = 0; i < rim.count; i++) {
      const f = sin((PI * Math.floor(i / 9)) / 32);
      rim.setXYZ(i, restRim[i * 3] + jaw.x * f, restRim[i * 3 + 1] + jaw.y * f + raise * (1 - f), restRim[i * 3 + 2] + jaw.z * f);
    }
    rim.needsUpdate = true;
    for (const tooth of teeth) {
      tooth.visible = gap > 0.029;
      tooth.scale.y = ease(gap, 0.029, 0.069);
      tooth.position.set(0, CENTER_LIP + raise - 0.012 - 0.016 * tooth.scale.y, middle.z + 0.003);
    }
  };

  const carrot = group(face, 0, -0.135, -0.028);
  carrot.name = 'carrot';
  carrot.visible = false;
  mesh(carrot, new LatheGeometry([[0, 0], [0.023, 0], [0.053, 0.115], [0.094, 0.286], [0.139, 0.546], [0.145, 0.626], [0.13, 0.678], [0.07, 0.702], [0, 0.707]]
    .map(([x, y]) => new Vector2(x, y)), 24), matte(0xff7522));
  const leafMaterial = matte(0x77b73d);
  for (let i = -1; i <= 1; i++) ball(carrot, leafMaterial, i * 0.094, 0.81, 0, 0.075, 0.196, 0.059).rotation.z = -i * 0.56;

  return {
    whiskerPixels,
    whiskerUnit,
    ears,
    tintEars(left, right) {
      flaps[0].color.set(left);
      flaps[1].color.set(right);
    },
    setEyes(amount) {
      for (const { closed, eye, lid } of eyes) {
        closed.value = amount;
        eye.visible = amount < 0.975;
        lid.visible = amount >= 0.975;
      }
    },
    sniff(lift, follow, time, asleep) {
      nose.position.set(0.003 * sin(8 * time) * lift, 0.024 * lift, 0.011 * lift);
      nose.scale.set(1 + 0.064 * lift, 1 - 0.043 * lift, 1 + 0.07 * lift);
      nose.rotation.x = -0.116 * lift;
      moveMouth(lift);
      for (const { hair, root, s, i } of hairs) {
        hair.position.y = root.y + 0.006 * lift;
        hair.rotation.y = -s * (0.059 * follow + 0.011 * lift) * (1 - 0.045 * i);
        hair.rotation.z = s * (0.024 * follow + 0.008 * sin(time * 3.5 + 0.2 * i + s * 0.2) - (asleep ? 0.071 : 0));
      }
    },
    chew(seconds, withCarrot) {
      if (seconds === null || seconds < 0 || seconds >= CHEW_SECONDS) {
        jaw.set(0, 0, 0);
        carrot.visible = false;
        return 0;
      }
      const i = STROKES.findIndex((end) => end > seconds) - 1;
      const f = (seconds - STROKES[i]) / (STROKES[i + 1] - STROKES[i]);
      const open = ease(f, 0.01, 0.39) * (1 - ease(f, 0.41, 0.78));
      const grind = sin(PI * f) ** 2 * sin(2 * PI * f - 0.62);
      const bite = BITES[i];
      jaw.set((i % 2 ? 1 : -1) * 0.029 * grind, -0.079 * open * bite, -0.027 * open * bite + 0.006 * grind);
      const remaining = 1 - MathUtils.lerp(EATEN[i], EATEN[i + 1], ease(f, 0.53, 0.89));
      carrot.visible = withCarrot && remaining > 0.001;
      carrot.position.copy(muzzlePoint(jaw.x * 0.38, CENTER_LIP - 0.01 + jaw.y * 0.34, 0.022));
      carrot.rotation.set(2.16 + 0.045 * open - 0.025 * grind, 0.02 * sin(5 * seconds), 0.38 + 0.056 * grind + 0.06 * sin(3 * seconds));
      const thickness = remaining ** 0.34;
      carrot.scale.set(thickness, remaining, thickness);
      return open * bite;
    },
  };
}

/** The heart that appears above a petted Piggie. */
export function buildHeart(parent: Object3D) {
  const outline = new Shape();
  outline.moveTo(0, -0.19);
  outline.bezierCurveTo(-0.42, 0.09, -0.12, 0.28, 0, 0.12);
  outline.bezierCurveTo(0.12, 0.28, 0.42, 0.09, 0, -0.19);
  const heart = mesh(parent, new ExtrudeGeometry(outline, {
    depth: 0.065, bevelThickness: 0.047, bevelSize: 0.034, bevelSegments: 4,
  }), matte(0xff566b));
  heart.name = 'heart';
  heart.visible = false;
  return heart;
}
