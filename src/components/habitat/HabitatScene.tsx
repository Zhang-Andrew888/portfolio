import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { readPageLighting } from '../herd/lighting';
import { watchContextLoss, type Footprint, type HabitatLayout } from './contracts';
import { getHabitatLayout, getHabitatObject } from './layout';

// Blockout materials: warm wood, cream hay bedding, and a lighter strip for the open corridor.
const BEDDING = '#e6d3a3';
const CORRIDOR_FLOOR = '#f1e4c0';
const WOOD = '#8a5a30';

// A consumer sees the shared layout through this context, never through the scene's meshes.
const HabitatStageContext = createContext<{ layout: HabitatLayout } | null>(null);

/** The shared layout snapshot, for scene children rendered inside the stage. */
export function useHabitatStage(): { layout: HabitatLayout } {
  const stage = useContext(HabitatStageContext);
  if (!stage) throw new Error('useHabitatStage must be used inside the Habitat Stage.');
  return stage;
}

/** Places its children at the rest transform of the object with this id. Animate beneath it, never on it. */
export function HabitatObject({ id, children }: { id: string; children?: ReactNode }) {
  const { rest } = getHabitatObject(useHabitatStage().layout, id);
  return (
    <group position={[...rest.position]} rotation={[0, rest.rotationY, 0]}>
      {children}
    </group>
  );
}

function Slab({ bounds, y, height, color }: { bounds: Footprint; y: number; height: number; color: string }) {
  return (
    <mesh position={[(bounds.minX + bounds.maxX) / 2, y + height / 2, (bounds.minZ + bounds.maxZ) / 2]}>
      <boxGeometry args={[bounds.maxX - bounds.minX, height, bounds.maxZ - bounds.minZ]} />
      <meshStandardMaterial color={color} />
    </mesh>
  );
}

/** The cage's bedding floor, the open corridor across it, and a low wooden wall all round. */
function Cage({ layout }: { layout: HabitatLayout }) {
  const { width, depth, wallHeight, floorY } = layout.cage;
  const [halfW, halfD, thick] = [width / 2, depth / 2, 0.15];
  // The front wall is lower still, so the camera sees over it into the cage.
  const frontHeight = wallHeight / 2;
  const walls: [Footprint, number][] = [
    [{ minX: -halfW - thick, maxX: halfW + thick, minZ: -halfD - thick, maxZ: -halfD }, wallHeight],
    [{ minX: -halfW - thick, maxX: halfW + thick, minZ: halfD, maxZ: halfD + thick }, frontHeight],
    [{ minX: -halfW - thick, maxX: -halfW, minZ: -halfD, maxZ: halfD }, wallHeight],
    [{ minX: halfW, maxX: halfW + thick, minZ: -halfD, maxZ: halfD }, wallHeight],
  ];
  return (
    <group>
      <Slab bounds={{ minX: -halfW, maxX: halfW, minZ: -halfD, maxZ: halfD }} y={floorY - 0.1} height={0.1} color={BEDDING} />
      {layout.corridor.map((strip, index) => (
        <Slab key={index} bounds={strip} y={floorY} height={0.01} color={CORRIDOR_FLOOR} />
      ))}
      {walls.map(([bounds, height], index) => (
        <Slab key={index} bounds={bounds} y={floorY} height={height} color={WOOD} />
      ))}
    </group>
  );
}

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
  const layout = getHabitatLayout();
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
      camera={{ position: [0, 13, 12], fov: 40 }}
      onCreated={({ camera }) => {
        camera.lookAt(...layout.overview.target);
      }}
      // The stage never takes pointer input, so page scrolling is never intercepted.
      style={{ pointerEvents: 'none' }}
    >
      <SceneSignals onReady={onReady} onContextLost={onContextLost} />
      <hemisphereLight args={[lighting.sky, lighting.ground, lighting.ambientIntensity]} />
      <directionalLight color={lighting.key} intensity={lighting.keyIntensity} position={[2, 4, 3]} />
      <HabitatStageContext.Provider value={{ layout }}>
        <Cage layout={layout} />
      </HabitatStageContext.Provider>
    </Canvas>
  );
}
