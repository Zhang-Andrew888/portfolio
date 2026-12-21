import { useEffect, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { CAGE_PROPS } from '../props/registry';
import type { SectionId } from '../../data/sections';
import { watchContextLoss, type StageLifecycle } from './lifecycle';
import FloorView from './FloorView';
import PropView from './PropView';
import FrameScheduler from './FrameScheduler';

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

interface PropSlot {
  id: SectionId;
  slot: HTMLElement;
  section: Element | null;
}

/** Every Prop Slot on the page that has a Cage Prop, with the Section that holds it. */
function findPropSlots(): PropSlot[] {
  return Array.from(document.querySelectorAll<HTMLElement>('[data-prop-slot]')).flatMap((slot) => {
    const id = slot.dataset.propSlot as SectionId;
    return id in CAGE_PROPS ? [{ id, slot, section: slot.closest('section') }] : [];
  });
}

interface CageFloorTarget {
  floor: HTMLElement;
  section: Element | null;
}

/** The Cage Floor in Wheek at Me, if the page has one. */
function findCageFloor(): CageFloorTarget | null {
  const floor = document.querySelector<HTMLElement>('[data-cage-floor]');
  return floor ? { floor, section: floor.closest('section') } : null;
}

/** The one WebGL canvas for the page: transparent, fixed behind the header, and invisible to the pointer and to assistive tech. */
export default function StageCanvas({ lifecycle, motion }: StageCanvasProps) {
  const [slots] = useState(findPropSlots);
  const [cageFloor] = useState(findCageFloor);
  return (
    <div
      aria-hidden="true"
      data-stage-layer
      data-motion={motion}
      style={{ position: 'fixed', inset: 0, height: '100lvh', zIndex: 'var(--z-stage)', pointerEvents: 'none' }}
    >
      <Canvas
        frameloop="demand"
        gl={{ alpha: true, antialias: true }}
        style={{ pointerEvents: 'none' }}
        tabIndex={-1}
      >
        <FrameScheduler motion={motion}>
          <StageEvents lifecycle={lifecycle} />
          {slots.map(({ id, slot, section }) => (
            <PropView key={id} id={id} slot={slot} section={section} motion={motion} />
          ))}
          {cageFloor && (
            <FloorView floor={cageFloor.floor} section={cageFloor.section} motion={motion} />
          )}
        </FrameScheduler>
      </Canvas>
    </div>
  );
}
