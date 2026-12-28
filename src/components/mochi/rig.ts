import { Group, MathUtils, Mesh, MeshBasicMaterial, Vector3, type Material } from 'three';
import { createRandom } from '../../scripts/random';
import { coatById, type CoatId } from './coats';
import { buildFace, CHEW_SECONDS } from './face';
import { buildFeet, buildPrints, STRIDE } from './feet';
import { bodyGeometry, type Detail } from './geometry';
import { dyeFur, furMaterial, furUniforms } from './materials';
import { group, mesh, shadow, SPHERE } from './parts';
import { HEAD_PIVOT } from './shape';

export type MochiActivity = 'walk' | 'munch' | 'nap' | 'idle';

/** World units per model unit at Piggie scale 1. */
const MODEL_SCALE = 0.66;
/** Model z that sits over the Piggie's position, so it turns about its middle. */
const CENTER_Z = 0.12;
/** Munching: a bout of bites, then a pause before the next mouthful. */
const MOUTHFUL_SECONDS = CHEW_SECONDS + 1.4;
/** Radians per second a Piggie can turn. */
const TURN_SPEED = 4;
/** Vary the intervals and strengths so pauses and double sniffs alternate. */
const BREATHS = [[0.12, 0.85], [0.334, 1], [0.592, 0.63], [1.51, 0.78], [1.766, 0.95], [2.068, 0.51], [3.59, 0.88], [3.792, 0.69], [4.018, 1], [4.225, 0.58], [5.42, 0.57], [6.49, 0.9], [6.737, 0.72]];
const BREATH_LOOP = 7.96;

const { sin, abs, PI } = Math;
const ease = MathUtils.smoothstep;

function sniffStrength(time: number): number {
  let level = 0;
  for (const [start, strength] of BREATHS) {
    const dt = (((time - start) % BREATH_LOOP) + BREATH_LOOP) % BREATH_LOOP;
    const offset = dt > BREATH_LOOP / 2 ? dt - BREATH_LOOP : dt;
    if (offset > -0.165 && offset < 0.26) level += strength * Math.exp(-((offset / (offset < 0 ? 0.043 : 0.079)) ** 2));
  }
  return level;
}

const angleDelta = (a: number) => Math.atan2(sin(a), Math.cos(a));

export interface MochiFrame {
  /** Seconds on any clock that only moves forward. */
  time: number;
  activity: MochiActivity;
  position: readonly [number, number, number];
  /** Turns the Piggie around the vertical axis, in radians; 0 faces +x. */
  heading: number;
  scale: number;
  /** When false the Piggie holds its rest pose. */
  animate: boolean;
}

export interface Mochi {
  /** Add to a scene; positions inside are world coordinates. */
  root: Group;
  /** CSS pixels per world unit, so whiskers never get thinner than a pixel. */
  setPixelsPerUnit(pixels: number): void;
  update(frame: MochiFrame): void;
  dispose(): void;
}

export function createMochi({ coat, seed = 0, detail }: {
  coat: CoatId;
  seed?: number;
  detail: Detail;
}): Mochi {
  const root = new Group();
  const prints = buildPrints(root);
  const walker = group(root);
  walker.name = 'walker';
  const pig = group(walker, 0, 0, -CENTER_Z);
  shadow(pig, 0.03, -0.14, 3.3, 5.5, 0.2);
  shadow(pig, 0, -0.27, 2.55, 4.55, 0.29);
  const body = group(pig);
  body.name = 'body';

  const uniforms = furUniforms();
  // Shared between Piggies, so dispose() leaves it alone.
  const furred = bodyGeometry(detail);
  mesh(body, furred, furMaterial(uniforms));
  const head = group(body, ...HEAD_PIVOT);
  head.name = 'head';
  const jaw = uniforms.jaw.value;
  const face = buildFace(head, jaw);
  const feet = buildFeet(pig);

  const random = createRandom(Math.floor(seed * 1000) + 808);
  const blinking = { at: seed + 1.8, seconds: 0.234, depth: 1 };
  const motion = {
    time: null as number | null,
    x: 0,
    z: 0,
    heading: 0,
    turnRate: 0,
    phase: 0,
    pace: 0,
    asleep: 0,
    dip: 0,
  };

  const colors = coatById(coat);
  dyeFur(uniforms, colors);
  face.tintEars(colors.skin, colors.rightEar ?? colors.skin);
  // Feet are white on the marked coats and match the skin on the others.
  feet.tint(colors.pattern === 'dutch' || colors.pattern === 'tortoiseshell' ? '#ffffff' : colors.skin);

  const blink = (time: number) => {
    if (time > blinking.at + blinking.seconds) {
      blinking.at = time + (random() < 0.09 ? 0.17 : 3.4 + random() * 5.3);
      blinking.seconds = 0.204 + random() * 0.084;
      blinking.depth = random() < 0.16 ? 0.76 : 1;
    }
    const u = (time - blinking.at) / blinking.seconds;
    return blinking.depth * ease(u, 0, 0.34) * (1 - ease(u, 0.44, 1));
  };

  const update: Mochi['update'] = ({ time, activity, position, heading, scale, animate }) => {
    const first = motion.time === null;
    const dt = first ? 0 : MathUtils.clamp(time - motion.time!, 0, 0.125);
    motion.time = time;
    const unit = MODEL_SCALE * scale;
    const [x, y, z] = position;
    // A jump, such as a resized floor, is not a step.
    const moved = first ? 0 : Math.min(Math.hypot(x - motion.x, z - motion.z), 0.2);
    motion.x = x;
    motion.z = z;

    const change = angleDelta(heading - motion.heading);
    const turn = !animate || first ? change : MathUtils.clamp(change, -TURN_SPEED * dt, TURN_SPEED * dt);
    motion.heading += turn;
    const turnRate = !animate || first || dt === 0 ? 0 : turn / dt;
    motion.turnRate = MathUtils.lerp(motion.turnRate, turnRate, animate ? 1 - Math.exp(-9 * dt) : 1);

    walker.position.set(x, y, z);
    // The model's nose points along +z; heading 0 faces +x.
    walker.rotation.y = motion.heading + PI / 2;
    walker.scale.setScalar(unit);
    face.whiskerUnit.value = unit;

    const walking = animate && activity === 'walk' && moved > 1e-6;
    motion.pace = !animate ? 0 : MathUtils.clamp(motion.pace + dt * (walking ? 2.6 : -3.7), 0, 1);
    const strength = ease(motion.pace, 0, 1);
    motion.phase = animate
      ? (motion.phase + moved / (STRIDE * unit || 1) + abs(motion.turnRate) * dt * 0.35 * strength) % 1
      : 0;

    // Ease between activities; the first frame starts in its pose.
    const blendIn = !animate || first ? 1 : 1 - Math.exp(-6 * dt);
    const sleeping = animate && activity === 'nap';
    motion.asleep = MathUtils.lerp(motion.asleep, Number(sleeping), blendIn);
    const munching = animate && activity === 'munch';
    motion.dip = MathUtils.lerp(motion.dip, munching ? 0.45 : 0, blendIn);

    const mouthful = (((time + seed) % MOUTHFUL_SECONDS) + MOUTHFUL_SECONDS) % MOUTHFUL_SECONDS;
    const opening = face.chew(munching ? mouthful : null);

    const pulse = animate ? sin((time + seed) * MathUtils.lerp(3.5, 2.1, motion.asleep)) : 0;
    const sway = sin(motion.phase * 2 * PI) * 0.027 * strength;
    const bounce = 0.024 * strength * (1 - Math.cos(4 * PI * motion.phase));
    const nod = strength * sin(motion.phase * 4 * PI);
    body.position.set(sway, bounce, 0);
    body.scale.y = MathUtils.lerp(1, 0.86, motion.asleep) + pulse * 0.009;
    head.rotation.set(
      MathUtils.lerp(0.027 + 0.022 * nod + 0.025 * opening, 0.24, motion.asleep)
        + motion.dip * 0.35,
      0.089 * motion.turnRate,
      0.014 + 0.012 * pulse + 0.013 * nod,
    );
    head.updateMatrix();
    uniforms.turn.value.setFromMatrix4(head.matrix);

    const still = !animate || sleeping;
    const lift = still ? 0 : sniffStrength(time + seed);
    const follow = still ? 0 : sniffStrength(time + seed - 0.031);
    face.sniff(lift, follow, animate ? time + seed : 0, sleeping);
    face.ears.forEach((ear, i) => {
      ear.rotation.z = (i ? 1 : -1) * (-0.068 + 0.041 * nod - 0.095 * motion.asleep);
    });
    face.setEyes(Math.max(animate ? blink(time) : 0, ease(motion.asleep, 0, 1)));

    if (animate) prints.fade(walking ? dt : dt * 10);
    else prints.clear();
    feet.step(
      { phase: motion.phase, strength, turnRate: motion.turnRate, sway, bounce },
      uniforms.pawOffset.value,
      (pawX, pawZ, side) => {
        walker.updateMatrix();
        const at = new Vector3(pawX, 0.012 / unit, pawZ - CENTER_Z).applyMatrix4(walker.matrix);
        prints.add(at, walker.rotation.y + side * 0.09, unit);
      },
    );
  };

  return {
    root,
    setPixelsPerUnit(pixels) {
      face.whiskerPixels.value = pixels;
    },
    update,
    dispose() {
      const materials = new Set<Material>();
      root.traverse((object) => {
        if (!(object instanceof Mesh)) return;
        if (object.geometry !== furred && object.geometry !== SPHERE) object.geometry.dispose();
        materials.add(object.material as Material);
      });
      for (const material of materials) {
        if (material instanceof MeshBasicMaterial) material.map?.dispose();
        material.dispose();
      }
    },
  };
}
