import { useLayoutEffect, useRef, useSyncExternalStore } from 'react';
import { useThree } from '@react-three/fiber';
import type { HabitatLayout, OverviewPose, StageViewport } from '../contracts';
import { useStageFraming } from '../OverviewCamera';
import type { RouteCameraPort, RouteController } from './contracts';
import { routeControlInsets, sampleRoutePose } from './poses';

interface CameraBridgeOptions {
  layout: HabitatLayout;
  viewport: () => StageViewport | null;
  claimCamera: () => () => void;
  applyPose: (pose: OverviewPose) => void;
}

/** The first guided write takes ownership; no overview resize can compete after that. */
export function createGuidedRouteCameraPort({
  layout, viewport, claimCamera, applyPose,
}: CameraBridgeOptions): RouteCameraPort & { dispose(): void } {
  let release: (() => void) | null = null;
  return {
    apply(progress) {
      const size = viewport();
      const stage = typeof document === 'undefined' ? null : document.querySelector('.habitat-stage-canvas');
      const insets = stage ? routeControlInsets(stage.getBoundingClientRect(),
        Array.from(document.querySelectorAll('[data-mood-toggle], .habitat-tour-guide a, .habitat-tour-guide p'))
          .map((control) => control.getBoundingClientRect())) : undefined;
      const pose = size && sampleRoutePose(layout, size, progress, insets);
      if (!pose) throw new Error('The Habitat camera has no usable viewport.');
      release ??= claimCamera();
      applyPose(pose);
    },
    dispose() {
      release?.();
      release = null;
    },
  };
}

/** Connect the existing demand renderer to the single host-owned route controller. */
export default function GuidedRouteCamera({
  controller, onCameraReady,
}: {
  controller: RouteController;
  onCameraReady: () => void;
}) {
  const framing = useStageFraming();
  const viewport = useSyncExternalStore(framing.subscribe, framing.viewport);
  // Source: https://r3f.docs.pmnd.rs/api/hooks#usethree — invalidate requests a frame from the demand renderer.
  const camera = useThree((state) => state.camera);
  const invalidate = useThree((state) => state.invalidate);
  const activePort = useRef<ReturnType<typeof createGuidedRouteCameraPort> | null>(null);

  useLayoutEffect(() => {
    const port = createGuidedRouteCameraPort({
      layout: framing.layout,
      viewport: framing.viewport,
      claimCamera: framing.claimCamera,
      applyPose(pose) {
        camera.position.set(...pose.position);
        camera.lookAt(...pose.target);
        camera.updateMatrixWorld();
        invalidate();
      },
    });
    activePort.current = port;
    const detach = controller.attachCamera(port);
    onCameraReady();
    return () => {
      detach();
      port.dispose();
      activePort.current = null;
    };
  }, [camera, controller, framing, invalidate, onCameraReady]);

  useLayoutEffect(() => {
    if (viewport && controller.controls.getSnapshot().mode === 'guided') {
      activePort.current?.apply(controller.controls.getSnapshot().progress);
    }
  }, [controller, viewport]);

  return null;
}
