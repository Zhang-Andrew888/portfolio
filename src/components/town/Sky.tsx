import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { BackSide, Color, type Mesh } from 'three';

/** A dome around the camera, so haze meets the sea wherever the camera looks. */
export default function Sky({ haze }: { haze: string }) {
  const dome = useRef<Mesh>(null);
  const uniforms = useMemo(
    () => ({ haze: { value: new Color(haze) }, middle: { value: new Color('#9fd0f0') }, top: { value: new Color('#3f93d8') } }),
    [haze],
  );

  useFrame(({ camera }) => dome.current?.position.copy(camera.position));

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
