import { useEffect, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { CanvasTexture, Color, InstancedBufferAttribute, InstancedBufferGeometry, PlaneGeometry, ShaderMaterial, Vector3 } from 'three';
import { HERO } from '../../data/site';
import { createRandom } from '../herd/random';
import { SKY_HEIGHT, backAway } from './journey';
import { useMoving } from './moving';
import { skywrite } from './skywriting';

interface Puff {
  at: Vector3;
  size: number;
  color: Color;
  phase: number;
  /** How far it drifts to either side. */
  drift: number;
  /** How much it rises when the camera backs away on a narrow screen. */
  lift: number;
  /** 1 for the clean edge of a letter, 0 for the soft edge of a cloud. */
  crisp: number;
}

/** Clouds placed by hand around the opening view: [x, height above the start, depth, size]. */
const FRAME: readonly [number, number, number, number][] = [
  // A bank of cloud below, to rest on.
  [-22, -13, 40, 7], [-8, -15, 45, 8], [8, -14, 42, 7.5], [23, -12, 38, 7], [0, -17, 55, 9],
  // Either side, clear of the name.
  [-27, -8, 34, 5.5], [28, -8, 32, 6], [-31, 13, 28, 5], [32, 14, 24, 5.5],
  // Far away, for depth.
  [-52, -16, -20, 12], [46, -18, -35, 13], [-60, -14, -70, 11], [58, -12, -60, 9], [4, -16, -40, 14],
  [-84, 2, -50, 12], [86, 0, -45, 12],
];

/** The name: where it hangs, and how its letters are drawn. */
const NAME = { y: SKY_HEIGHT + 6, z: 40, size: 2.05, radius: 38, step: 0.2, stroke: 0.36, lift: 6 };

function plan(): Puff[] {
  const random = createRandom(29);
  const puffs: Puff[] = [];
  const shade = new Color('#c4daf0');
  const lit = new Color('#ffffff');
  const letterShade = new Color('#8fb6e2');
  // Whiter than white, to stay bright through the tone mapping.
  const letterLit = new Color('#ffffff').multiplyScalar(1.15);

  const cloud = (x: number, y: number, z: number, size: number) => {
    const phase = random() * Math.PI * 2;
    for (let i = 0; i < 26; i += 1) {
      const u = random() * 2 - 1;
      const rise = random() ** 1.6 * (1 - u * u * 0.8);
      puffs.push({
        at: new Vector3(x + u * size * 1.3, y + (rise - 0.25) * size * 0.8, z + (random() - 0.5) * size),
        size: size * (0.55 + random() * 0.55) * (1 - Math.abs(u) * 0.35),
        color: shade.clone().lerp(lit, Math.min(1, rise * 2.2)),
        phase,
        drift: 2.5,
        lift: 0,
        crisp: 0,
      });
    }
  };

  for (const [x, y, z, size] of FRAME) cloud(x, SKY_HEIGHT + y, z, size);
  // The layer the camera drops through, thinner down the middle of the path.
  for (let i = 0; i < 30; i += 1) {
    const side = i % 2 ? 1 : -1;
    cloud(side * (9 + random() * 36), 58 + random() * 30, 26 + random() * 48, 2.5 + random() * 2.5);
  }

  // Each stroke is a solid line of puffs with smaller ones billowing out of it, white above and blue below.
  for (const [x, y] of skywrite(HERO.name, NAME)) {
    const puff = (dx: number, dy: number, dz: number, scale: number, light: number) =>
      puffs.push({
        at: new Vector3(x + dx, NAME.y + y + dy, NAME.z + dz),
        size: NAME.stroke * scale,
        color: letterShade.clone().lerp(letterLit, light),
        phase: 0,
        drift: 0.35,
        lift: NAME.lift,
        crisp: 1,
      });
    puff(0.04, -0.16, -0.6, 1.05 + random() * 0.2, 0);
    puff(0, 0, 0, 1, 0.8);
    if (random() < 0.8) {
      const angle = random() * Math.PI * 2;
      const reach = NAME.stroke * (0.3 + random() * 0.35);
      const rise = Math.sin(angle);
      puff(Math.cos(angle) * reach, rise * reach, 0.25 + rise * 0.15, 0.55 + random() * 0.55, 0.85 + rise * 0.15);
    }
  }
  return puffs;
}

/** One soft, slightly lumpy blob. */
function puffTexture(): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const context = canvas.getContext('2d')!;
  const random = createRandom(41);
  const blob = (x: number, y: number, r: number, alpha: number) => {
    const gradient = context.createRadialGradient(x, y, 0, x, y, r);
    gradient.addColorStop(0, `rgba(255,255,255,${alpha})`);
    gradient.addColorStop(0.62, `rgba(255,255,255,${alpha * 0.8})`);
    gradient.addColorStop(1, 'rgba(255,255,255,0)');
    context.fillStyle = gradient;
    context.fillRect(x - r, y - r, r * 2, r * 2);
  };
  blob(128, 128, 90, 0.95);
  for (let i = 0; i < 18; i += 1) {
    const angle = (i / 18) * Math.PI * 2;
    blob(128 + Math.cos(angle) * 68, 128 + Math.sin(angle) * 68, 30 + random() * 24, 0.7);
  }
  return new CanvasTexture(canvas);
}

/** Every puff is a camera-facing square, drawn in one call from far to near. */
export default function Clouds() {
  const puffs = useMemo(plan, []);

  const { geometry, material } = useMemo(() => {
    const plane = new PlaneGeometry(2, 2);
    const geometry = new InstancedBufferGeometry();
    geometry.index = plane.index;
    geometry.setAttribute('position', plane.getAttribute('position'));
    geometry.setAttribute('uv', plane.getAttribute('uv'));
    geometry.setAttribute('offset', new InstancedBufferAttribute(new Float32Array(puffs.length * 4), 4));
    geometry.setAttribute('tint', new InstancedBufferAttribute(new Float32Array(puffs.length * 3), 3));
    geometry.setAttribute('crisp', new InstancedBufferAttribute(new Float32Array(puffs.length), 1));
    geometry.instanceCount = puffs.length;
    const material = new ShaderMaterial({
      uniforms: { map: { value: puffTexture() } },
      transparent: true,
      depthWrite: false,
      toneMapped: false,
      vertexShader: /* glsl */ `
        attribute vec4 offset;
        attribute vec3 tint;
        attribute float crisp;
        varying vec2 vUv;
        varying vec3 vTint;
        varying float vFade;
        varying float vCrisp;
        void main() {
          vUv = uv;
          vTint = tint;
          vCrisp = crisp;
          vec4 view = viewMatrix * vec4(offset.xyz, 1.0);
          // Puffs thin out as the camera reaches them, so passing through never pops.
          vFade = smoothstep(offset.w * 1.5, offset.w * 6.0, -view.z);
          view.xy += position.xy * offset.w;
          gl_Position = projectionMatrix * view;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform sampler2D map;
        varying vec2 vUv;
        varying vec3 vTint;
        varying float vFade;
        varying float vCrisp;
        void main() {
          // Letters are round balls lit from above, with a little softness at the edge.
          float reach = length(vUv - 0.5) * 2.0;
          float edge = fwidth(reach);
          float disc = 1.0 - smoothstep(0.7 - edge, 0.9 + edge, reach);
          // Their undersides melt into the puffs behind.
          disc *= mix(0.25, 1.0, smoothstep(0.1, 0.55, vUv.y));
          float alpha = mix(texture2D(map, vUv).a * 0.92, disc, vCrisp) * vFade;
          if (alpha < 0.01) discard;
          vec3 soft = vTint * mix(0.88, 1.0, vUv.y);
          vec3 round = vTint * mix(vec3(0.78, 0.87, 0.97), vec3(1.0), smoothstep(0.08, 0.6, vUv.y));
          gl_FragColor = vec4(mix(soft, round, vCrisp), alpha);
          #include <colorspace_fragment>
        }
      `,
    });
    return { geometry, material };
  }, [puffs]);

  useEffect(
    () => () => {
      geometry.dispose();
      material.uniforms.map.value.dispose();
      material.dispose();
    },
    [geometry, material],
  );

  const moving = useMoving();

  useFrame(({ camera, clock, size }) => {
    const back = backAway(size.width / size.height) - 1;
    puffs.sort((a, b) => b.at.distanceToSquared(camera.position) - a.at.distanceToSquared(camera.position));
    const offset = geometry.getAttribute('offset') as InstancedBufferAttribute;
    const tint = geometry.getAttribute('tint') as InstancedBufferAttribute;
    const crisp = geometry.getAttribute('crisp') as InstancedBufferAttribute;
    puffs.forEach((puff, i) => {
      // Whole clouds, and the name, drift slowly from side to side.
      const drift = moving ? Math.sin(clock.elapsedTime * 0.06 + puff.phase) * puff.drift : 0;
      offset.setXYZW(i, puff.at.x + drift, puff.at.y + puff.lift * back, puff.at.z, puff.size);
      tint.setXYZ(i, puff.color.r, puff.color.g, puff.color.b);
      crisp.setX(i, puff.crisp);
    });
    offset.needsUpdate = true;
    tint.needsUpdate = true;
    crisp.needsUpdate = true;
  });

  return <mesh geometry={geometry} material={material} frustumCulled={false} renderOrder={1} />;
}
