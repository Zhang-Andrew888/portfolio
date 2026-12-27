import { useEffect, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { CanvasTexture, Color, InstancedBufferAttribute, InstancedBufferGeometry, PlaneGeometry, ShaderMaterial, Vector3 } from 'three';
import { createRandom } from '../herd/random';
import { SKY_HEIGHT } from './journey';
import { useMoving } from './moving';

interface Puff {
  at: Vector3;
  size: number;
  color: Color;
  phase: number;
}

/** Clouds placed by hand around the opening view: [x, height above the start, depth, size]. */
const FRAME: readonly [number, number, number, number][] = [
  // A bank of cloud below, to rest on.
  [-22, -13, 40, 7], [-8, -15, 45, 8], [8, -14, 42, 7.5], [23, -12, 38, 7], [0, -17, 55, 9],
  // Either side and above.
  [-24, -2, 34, 6], [25, 1, 32, 6.5], [-21, 12, 28, 5], [22, 13, 24, 5.5],
  // Far away, for depth.
  [-52, -6, -20, 12], [46, -9, -35, 13], [-24, 14, -70, 11], [30, 19, -60, 9], [4, -16, -40, 14],
  [-70, 8, -50, 12], [72, 6, -45, 12],
];

function plan(): Puff[] {
  const random = createRandom(29);
  const puffs: Puff[] = [];
  const shade = new Color('#c4daf0');
  const lit = new Color('#ffffff');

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
      });
    }
  };

  for (const [x, y, z, size] of FRAME) cloud(x, SKY_HEIGHT + y, z, size);
  // The layer the camera drops through, thinner down the middle of the path.
  for (let i = 0; i < 30; i += 1) {
    const side = i % 2 ? 1 : -1;
    cloud(side * (9 + random() * 36), 58 + random() * 30, 26 + random() * 48, 2.5 + random() * 2.5);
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
    geometry.instanceCount = puffs.length;
    const material = new ShaderMaterial({
      uniforms: { map: { value: puffTexture() } },
      transparent: true,
      depthWrite: false,
      toneMapped: false,
      vertexShader: /* glsl */ `
        attribute vec4 offset;
        attribute vec3 tint;
        varying vec2 vUv;
        varying vec3 vTint;
        varying float vFade;
        void main() {
          vUv = uv;
          vTint = tint;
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
        void main() {
          float alpha = texture2D(map, vUv).a * vFade;
          if (alpha < 0.01) discard;
          gl_FragColor = vec4(mix(vTint * 0.88, vTint, vUv.y), alpha * 0.92);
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

  useFrame(({ camera, clock }) => {
    puffs.sort((a, b) => b.at.distanceToSquared(camera.position) - a.at.distanceToSquared(camera.position));
    const offset = geometry.getAttribute('offset') as InstancedBufferAttribute;
    const tint = geometry.getAttribute('tint') as InstancedBufferAttribute;
    puffs.forEach((puff, i) => {
      // Whole clouds drift slowly from side to side.
      const drift = moving ? Math.sin(clock.elapsedTime * 0.06 + puff.phase) * 2.5 : 0;
      offset.setXYZW(i, puff.at.x + drift, puff.at.y, puff.at.z, puff.size);
      tint.setXYZ(i, puff.color.r, puff.color.g, puff.color.b);
    });
    offset.needsUpdate = true;
    tint.needsUpdate = true;
  });

  return <mesh geometry={geometry} material={material} frustumCulled={false} renderOrder={1} />;
}
