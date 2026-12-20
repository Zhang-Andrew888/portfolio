import { useLayoutEffect, useRef, useSyncExternalStore } from 'react';
import { useThree } from '@react-three/fiber';
import type { HabitatLayout, OverviewPose, StageViewport } from '../contracts';
import { overviewPose } from '../framing';
import { useStageFraming } from '../OverviewCamera';
import type { RouteCameraPort, RouteController, RouteInsets } from './contracts';
import { routeControlInsets, sampleRoutePose } from './poses';

interface CameraBridgeOptions {
  layout: HabitatLayout;
  viewport: () => StageViewport | null;
  claimCamera: () => () => void;
  applyPose: (pose: OverviewPose) => void;
  insets?: () => RouteInsets | undefined;
  subscribeInsets?: (listener: () => void) => () => void;
}

/** The first guided write takes ownership; no overview resize can compete after that. */
export function createGuidedRouteCameraPort({
  layout, viewport, claimCamera, applyPose, insets = () => undefined, subscribeInsets,
}: CameraBridgeOptions): RouteCameraPort & { restoreOverview(): void; dispose(): void } {
  let release: (() => void) | null = null;
  let lastProgress: number | null = null;
  let disposed = false;
  function apply(progress: number) {
    if (disposed) return;
    const size = viewport();
    const pose = size && sampleRoutePose(layout, size, progress, insets());
    if (!pose) throw new Error('The Habitat camera has no usable viewport.');
    release ??= claimCamera();
    lastProgress = progress;
    applyPose(pose);
  }
  const unsubscribe = subscribeInsets?.(() => {
    if (!disposed && lastProgress !== null) apply(lastProgress);
  });
  return {
    apply,
    /** Releasing a claim does not redraw, so show the static overview first, then let the stage own the camera again. */
    restoreOverview() {
      if (disposed || !release) return;
      const size = viewport();
      const pose = size && overviewPose(layout, size);
      try {
        if (pose) applyPose(pose);
      } finally {
        release();
        release = null;
        lastProgress = null;
      }
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      unsubscribe?.();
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
    const canvas = document.querySelector('.habitat-stage-canvas');
    const stage = canvas?.closest('.habitat-stage');
    const controls = () => Array.from(document.querySelectorAll(
      '[data-mood-toggle], .habitat-tour-guide a, .habitat-tour-guide p',
    ));
    const port = createGuidedRouteCameraPort({
      layout: framing.layout,
      viewport: framing.viewport,
      claimCamera: framing.claimCamera,
      insets() {
        if (!canvas || !stage) return undefined;
        const rect = canvas.getBoundingClientRect();
        const offset = stage.getBoundingClientRect().top;
        // Use the eventual pinned coordinates even before the stage reaches the viewport top.
        const pinned = { left: rect.left, right: rect.right, top: rect.top - offset, bottom: rect.bottom - offset };
        return routeControlInsets(pinned, controls().map((control) => {
          const occupied = control.getBoundingClientRect();
          return control.matches('[data-mood-toggle]') ? occupied : {
            left: occupied.left, right: occupied.right, top: occupied.top - offset, bottom: occupied.bottom - offset,
          };
        }));
      },
      subscribeInsets(changed) {
        if (!stage) return () => {};
        const reframe = () => {
          if (controller.controls.getSnapshot().mode === 'guided') changed();
        };
        const sizes = new ResizeObserver(reframe);
        const observeControls = () => {
          sizes.disconnect();
          sizes.observe(stage);
          controls().forEach((control) => sizes.observe(control));
          reframe();
        };
        const mounts = new MutationObserver(observeControls);
        mounts.observe(stage, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-tour-active'] });
        observeControls();
        return () => { sizes.disconnect(); mounts.disconnect(); };
      },
      applyPose(pose) {
        camera.position.set(...pose.position);
        camera.lookAt(...pose.target);
        camera.updateMatrixWorld();
        invalidate();
      },
    });
    activePort.current = port;
    const detach = controller.attachCamera(port);
    // A failed or disposed route hands the cage back at its overview, not at its last tour pose.
    const unsubscribe = controller.controls.subscribe(() => {
      if (controller.controls.getSnapshot().mode === 'inactive') port.restoreOverview();
    });
    onCameraReady();
    return () => {
      unsubscribe();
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
