import { useEffect, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { watchContextLoss, type StageLifecycle } from './lifecycle';

interface StageCanvasProps {
  lifecycle: StageLifecycle;
  /** False under reduced motion: nothing may animate. Mirrored to `data-motion` on the layer. */
  motion: boolean;
}

/** Reports `ready` once the first frame has been drawn, and `context-lost` if the GPU takes the context away. */
function StageEvents({ lifecycle }: Pick<StageCanvasProps, 'lifecycle'>) {
  const canvas = useThree((state) => state.gl.domElement);
  const reported = useRef(false);

  useEffect(() => watchContextLoss(canvas, () => lifecycle.fail('context-lost')), [canvas, lifecycle]);

  // Runs just before the draw, so the microtask fires once that frame is on screen.
  useFrame(() => {
    if (reported.current) return;
    reported.current = true;
    queueMicrotask(() => lifecycle.ready());
  });

  return null;
}

/** The one WebGL canvas for the page: transparent, fixed behind the header, and invisible to the pointer and to assistive tech. */
export default function StageCanvas({ lifecycle, motion }: StageCanvasProps) {
  return (
    <div
      aria-hidden="true"
      data-stage-layer
      data-motion={motion}
      style={{ position: 'fixed', inset: 0, zIndex: 'var(--z-stage)', pointerEvents: 'none' }}
    >
      <Canvas
        frameloop="demand"
        gl={{ alpha: true, antialias: true }}
        style={{ pointerEvents: 'none' }}
        tabIndex={-1}
      >
        <StageEvents lifecycle={lifecycle} />
      </Canvas>
    </div>
  );
}
