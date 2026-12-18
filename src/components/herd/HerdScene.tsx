import { useEffect, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { readPageLighting } from './lighting';

/** The Herd's scene. For now it holds only soft lighting that follows Day/Night. */
export default function HerdScene() {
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
      camera={{ position: [0, 0, 5], fov: 45 }}
      // Canvas defaults its wrapper to pointer-events: auto when it has no event source.
      style={{ pointerEvents: 'none' }}
    >
      <hemisphereLight args={[lighting.sky, lighting.ground, lighting.ambientIntensity]} />
      <directionalLight
        color={lighting.key}
        intensity={lighting.keyIntensity}
        position={[2, 4, 3]}
      />
    </Canvas>
  );
}
