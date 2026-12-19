import { createContext, useContext, useLayoutEffect, useState, type ReactNode } from 'react';
import { useThree } from '@react-three/fiber';
import type { HabitatLayout, StageFraming } from './contracts';
import { createOverviewFraming } from './framing';

const FramingContext = createContext<StageFraming | null>(null);

/** The stage's framing, for scene children that take over the camera or follow the viewport. */
export function useStageFraming(): StageFraming {
  const framing = useContext(FramingContext);
  if (!framing) throw new Error('useStageFraming must be used inside the Habitat Stage.');
  return framing;
}

/**
 * Frames the cage for the stage's size, now and whenever it changes, and shares the framing with its
 * children. It adds no controls and never touches the renderer, so a resize redraws the same canvas.
 */
export default function OverviewCamera({ layout, children }: { layout: HabitatLayout; children: ReactNode }) {
  const camera = useThree((state) => state.camera);
  const size = useThree((state) => state.size);
  const invalidate = useThree((state) => state.invalidate);
  const [framing] = useState(() =>
    createOverviewFraming(layout, (pose) => {
      camera.position.set(...pose.position);
      camera.lookAt(...pose.target);
      camera.updateMatrixWorld();
      invalidate();
    }),
  );

  // Before the first frame draws, so the Visitor never sees an unframed cage.
  useLayoutEffect(() => framing.resize(size), [framing, size]);

  return <FramingContext.Provider value={framing}>{children}</FramingContext.Provider>;
}
