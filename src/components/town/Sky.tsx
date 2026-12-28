import { useMemo, useRef, type RefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import { BackSide, Color, type Mesh } from 'three';
import type { Farewell } from './farewell';

/** The sky by day and at golden hour. The haze is also the color of the fog. */
export const HAZE = { day: new Color('#cfe8f5'), golden: new Color('#ffd3a0') };
const MIDDLE = { day: new Color('#9fd0f0'), golden: new Color('#f2ae92') };
const TOP = { day: new Color('#3f93d8'), golden: new Color('#8f9fd0') };

/** A dome around the camera, so haze meets the sea wherever the camera looks. */
export default function Sky({ farewell }: { farewell: RefObject<Farewell> }) {
  const dome = useRef<Mesh>(null);
  const uniforms = useMemo(
    () => ({ haze: { value: HAZE.day.clone() }, middle: { value: MIDDLE.day.clone() }, top: { value: TOP.day.clone() } }),
    [],
  );

  useFrame(({ camera }) => {
    dome.current?.position.copy(camera.position);
    const { golden } = farewell.current;
    uniforms.haze.value.lerpColors(HAZE.day, HAZE.golden, golden);
    uniforms.middle.value.lerpColors(MIDDLE.day, MIDDLE.golden, golden);
    uniforms.top.value.lerpColors(TOP.day, TOP.golden, golden);
  });

  return (
    <mesh ref={dome} renderOrder={-1} frustumCulled={false}>
      <sphereGeometry args={[700, 32, 16]} />
      <shaderMaterial
        uniforms={uniforms}
        side={BackSide}
        depthWrite={false}
        toneMapped={false}
        vertexShader={/* glsl */ `
          varying vec3 vDirection;
          void main() {
            vDirection = position;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `}
        fragmentShader={/* glsl */ `
          uniform vec3 haze;
          uniform vec3 middle;
          uniform vec3 top;
          varying vec3 vDirection;
          void main() {
            float height = normalize(vDirection).y;
            vec3 color = mix(haze, middle, smoothstep(0.0, 0.08, height));
            gl_FragColor = vec4(mix(color, top, smoothstep(0.06, 0.3, height)), 1.0);
            #include <colorspace_fragment>
          }
        `}
      />
    </mesh>
  );
}
