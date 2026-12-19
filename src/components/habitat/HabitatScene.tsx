import { useEffect, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { readPageLighting } from '../herd/lighting';

/** The blockout floor, in world units: a flat rectangle the camera looks down onto. */
const FLOOR_SIZE: [number, number] = [4, 3];

/**
 * The Habitat Stage's only canvas. It draws on demand, so a still scene costs nothing between
 * changes, and reports `onReady` once the renderer exists and the scene can draw.
 */
export default function HabitatScene({ onReady }: { onReady: () => void }) {
  const [lighting, setLighting] = useState(readPageLighting);

  useEffect(() => {
    const observer = new MutationObserver(() => setLighting(readPageLighting()));
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-mood'],
    });
    return () => observer.disconnect();
  }, []);

  return (
    <Canvas
      frameloop="demand"
      dpr={[1, 2]}
      camera={{ position: [0, 8, 7.2], fov: 40 }}
      onCreated={({ camera }) => {
        camera.lookAt(0, 0, 0);
        onReady();
      }}
      // The stage never takes pointer input, so page scrolling is never intercepted.
      style={{ pointerEvents: 'none' }}
    >
      <hemisphereLight args={[lighting.sky, lighting.ground, lighting.ambientIntensity]} />
      <directionalLight color={lighting.key} intensity={lighting.keyIntensity} position={[2, 4, 3]} />
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={FLOOR_SIZE} />
        <meshStandardMaterial color={lighting.key} />
      </mesh>
    </Canvas>
  );
}
