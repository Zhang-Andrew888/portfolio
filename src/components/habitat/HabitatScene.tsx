import { useEffect, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { readPageLighting } from '../herd/lighting';
import { watchContextLoss } from './contracts';

/** The blockout floor, in world units: a flat rectangle the camera looks down onto. */
const FLOOR_SIZE: [number, number] = [4, 3];

/**
 * Reports the renderer's real state to the stage: `onReady` on the first frame the initialized
 * scene draws, and `onContextLost` if the WebGL context is lost before or after that.
 */
function SceneSignals({ onReady, onContextLost }: SceneCallbacks) {
  const gl = useThree((state) => state.gl);
  const invalidate = useThree((state) => state.invalidate);
  const reported = useRef(false);

  useEffect(() => {
    if (gl.getContext().isContextLost()) {
      onContextLost();
      return;
    }
    const release = watchContextLoss(gl.domElement, onContextLost);
    // A demand-driven scene draws nothing until asked, so ask for the first frame.
    invalidate();
    return release;
  }, [gl, invalidate, onContextLost]);

  useFrame(() => {
    if (reported.current) return;
    reported.current = true;
    onReady();
  });

  return null;
}

interface SceneCallbacks {
  onReady: () => void;
  onContextLost: () => void;
}

/**
 * The Habitat Stage's only canvas. It draws on demand, so a still scene costs nothing between
 * changes. Errors thrown while the renderer starts or draws reach the stage's error boundary.
 */
export default function HabitatScene({ onReady, onContextLost }: SceneCallbacks) {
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
      }}
      // The stage never takes pointer input, so page scrolling is never intercepted.
      style={{ pointerEvents: 'none' }}
    >
      <SceneSignals onReady={onReady} onContextLost={onContextLost} />
      <hemisphereLight args={[lighting.sky, lighting.ground, lighting.ambientIntensity]} />
      <directionalLight color={lighting.key} intensity={lighting.keyIntensity} position={[2, 4, 3]} />
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={FLOOR_SIZE} />
        <meshStandardMaterial color={lighting.key} />
      </mesh>
    </Canvas>
  );
}
