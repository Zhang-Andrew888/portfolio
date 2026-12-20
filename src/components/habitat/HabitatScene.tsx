import { useEffect, useMemo, useRef, useSyncExternalStore, type ReactNode } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { readPageLighting } from '../herd/lighting';
import type { PresentationState } from '../../scripts/habitat-presentation';
import { watchContextLoss, type HabitatLayout } from './contracts';
import { FOV } from './framing';
import HabitatBlockout from './HabitatBlockout';
import { HabitatStageContext } from './HabitatStageContext';
import { getHabitatLayout } from './layout';
import OverviewCamera, { useStageFraming } from './OverviewCamera';
import GuidedRouteCamera from './route/GuidedRouteCamera';
import type { RouteController } from './route/contracts';
import { RouteProvider } from './route/RouteContext';

// Scene children compose beneath the stage through these, never through the scene's meshes.
export { HabitatObject, useHabitatStage } from './HabitatStageContext';
export { useStageFraming } from './OverviewCamera';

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
 * Publishes the layout and a presentation snapshot (mood, reduced motion, viewport) to scene children.
 * The snapshot is replaced when one of them changes and is stable otherwise, so consumers redraw only for a reason.
 */
function StageProvider({
  layout,
  presentation,
  children,
}: {
  layout: HabitatLayout;
  presentation: PresentationState;
  children: ReactNode;
}) {
  const framing = useStageFraming();
  const viewport = useSyncExternalStore(framing.subscribe, framing.viewport);
  const { mood, reducedMotion } = presentation;
  const value = useMemo(
    () => ({ layout, presentation: { mood, reducedMotion, viewport } }),
    [layout, mood, reducedMotion, viewport],
  );
  return <HabitatStageContext.Provider value={value}>{children}</HabitatStageContext.Provider>;
}

/**
 * The Habitat Stage's only canvas. It draws on demand, so a still scene costs nothing between
 * changes. A mood change updates the lights in place and redraws: the renderer, camera and objects
 * are never recreated. Errors thrown while the renderer starts or draws reach the stage's error boundary.
 */
export default function HabitatScene({
  onReady,
  onContextLost,
  presentation,
  controller,
  onCameraReady,
}: SceneCallbacks & { presentation: PresentationState; controller: RouteController; onCameraReady: () => void }) {
  const layout = getHabitatLayout();
  // The page's mood has already been applied to the lighting tokens by the time the stage hears of it.
  const lighting = useMemo(readPageLighting, [presentation.mood]);

  return (
    <Canvas
      frameloop="demand"
      dpr={[1, 2]}
      camera={{ position: [0, 13, 12], fov: FOV }}
      onCreated={({ camera }) => {
        camera.lookAt(...layout.overview.target);
      }}
      // The stage never takes pointer input, so page scrolling is never intercepted.
      style={{ pointerEvents: 'none' }}
    >
      <RouteProvider controls={controller.controls}>
        <OverviewCamera layout={layout}>
          <GuidedRouteCamera controller={controller} onCameraReady={onCameraReady} />
          <SceneSignals onReady={onReady} onContextLost={onContextLost} />
          <hemisphereLight color={lighting.sky} groundColor={lighting.ground} intensity={lighting.ambientIntensity} />
          <directionalLight color={lighting.key} intensity={lighting.keyIntensity} position={[2, 4, 3]} />
          <StageProvider layout={layout} presentation={presentation}>
            <HabitatBlockout layout={layout} />
          </StageProvider>
        </OverviewCamera>
      </RouteProvider>
    </Canvas>
  );
}
