import { useEffect, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { herdSchema } from '../../content/schemas';
import herdData from '../../data/herd.json';
import Piggie from './Piggie';
import { readPageLighting } from './lighting';
import { CAMERA, cameraY, herdStage, pageRect, unitsPerPixel, type Rect } from './stage';
import { piggieForPlace, settleSpot } from './settleSpot';
import { PLACES } from '../../data/places';
import { useMotionAllowed } from './useMotionAllowed';

const herd = herdSchema.parse(herdData);

/** Each Piggie turns toward the other so the pair faces in. */
const ROTATIONS_Y = [-0.55, Math.PI + 0.55];

/** The box The Hutch reserves for the Herd, in page pixels, or null if the page has none. */
function measureHerdArea(): Rect | null {
  const element = document.querySelector('#hutch [data-herd-area]');
  if (!element) return null;
  return pageRect(element.getBoundingClientRect(), { x: window.scrollX, y: window.scrollY });
}

/** The Hutch's Herd area, measured again whenever the layout around it may have changed. */
function useHerdArea(): Rect | null {
  const [area, setArea] = useState<Rect | null>(measureHerdArea);

  useEffect(() => {
    const measure = () => setArea(measureHerdArea());
    measure();
    window.addEventListener('resize', measure);
    // Fonts, images and the nav menu can change the page's layout without a resize.
    const observer = new ResizeObserver(measure);
    observer.observe(document.body);
    return () => {
      window.removeEventListener('resize', measure);
      observer.disconnect();
    };
  }, []);

  return area;
}

/**
 * The two Piggies standing in the Herd area of The Hutch, so they never cover text. The camera
 * follows the page's scroll so they stay in the page, not on the screen.
 */
interface PiggieTarget { x: number; y: number; scale: number; visible: boolean }
const HIDDEN: PiggieTarget = { x: 0, y: 0, scale: 0, visible: false };

function viewportTarget(spot: ReturnType<typeof settleSpot>, viewport: { width: number; height: number }, scrollY: number): PiggieTarget {
  const unit = unitsPerPixel(viewport.height);
  const centerX = (spot.left + spot.right) / 2;
  const centerY = (spot.top + spot.bottom) / 2;
  return {
    x: (centerX - viewport.width / 2) * unit,
    y: cameraY(scrollY, viewport) + (viewport.height / 2 - centerY) * unit,
    scale: spot.scale,
    visible: spot.visible,
  };
}

function contentBounds(section: HTMLElement): Rect {
  const hutch = section.querySelector<HTMLElement>('.hutch-content');
  if (hutch) {
    const rect = hutch.getBoundingClientRect();
    return { left: rect.left + window.scrollX, right: rect.right + window.scrollX, top: rect.top + window.scrollY, bottom: rect.bottom + window.scrollY };
  }
  const children = [...section.children].filter((child) => !child.hasAttribute('data-herd-area'));
  const rects = children.map((child) => child.getBoundingClientRect());
  return {
    left: Math.min(...rects.map((rect) => rect.left)) + window.scrollX,
    right: Math.max(...rects.map((rect) => rect.right)) + window.scrollX,
    top: Math.min(...rects.map((rect) => rect.top)) + window.scrollY,
    bottom: Math.max(...rects.map((rect) => rect.bottom)) + window.scrollY,
  };
}

function Stage({ animate, night }: { animate: boolean; night: boolean }) {
  const size = useThree((state) => state.size);
  const invalidate = useThree((state) => state.invalidate);
  const area = useHerdArea();
  const targets = useRef<[PiggieTarget, PiggieTarget]>([HIDDEN, HIDDEN]);
  const [visible, setVisible] = useState<[boolean, boolean]>([false, false]);

  useEffect(() => {
    if (area) {
      const stage = herdStage(area, size);
      for (const index of [0, 1] as const) {
        const position = { x: stage.xs[index], y: stage.y, scale: stage.scale, visible: true };
        targets.current[index] = position;
      }
      setVisible([true, true]);
    }
  }, [area, size]);

  useEffect(() => {
    const elements = PLACES.map(({ id }) => document.getElementById(id)).filter(
      (element): element is HTMLElement => Boolean(element),
    );
    const observer = new IntersectionObserver((entries) => {
      const entry = entries
        .filter((item) => item.isIntersecting)
        .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (!entry) return;
      const placeIndex = PLACES.findIndex(({ id }) => id === (entry.target as HTMLElement).id);
      const piggieIndex = piggieForPlace(placeIndex);
      const section = entry.target as HTMLElement;
      if (section.id === 'hutch') {
        if (area) {
          const sectionRect = section.getBoundingClientRect();
          const target = settleSpot(
            { left: sectionRect.left, right: sectionRect.right, top: sectionRect.top, bottom: sectionRect.bottom },
            size,
            { left: section.querySelector<HTMLElement>('.hutch-content')?.getBoundingClientRect().left ?? 0, right: section.querySelector<HTMLElement>('.hutch-content')?.getBoundingClientRect().right ?? 0, top: 0, bottom: 0 },
          );
          if (target.visible) targets.current[piggieIndex] = viewportTarget(target, size, window.scrollY);
        }
        return;
      }
      const sectionRect = section.getBoundingClientRect();
      const content = contentBounds(section);
      const target = settleSpot(
        { left: 0, right: size.width, top: sectionRect.top, bottom: sectionRect.bottom },
        size,
        { ...content, top: content.top - window.scrollY, bottom: content.bottom - window.scrollY, left: content.left - window.scrollX, right: content.right - window.scrollX },
      );
      targets.current[piggieIndex] = target.visible ? viewportTarget(target, size, window.scrollY) : HIDDEN;
      setVisible((current) => current.map((_, index) => index === piggieIndex ? target.visible : current[index]) as [boolean, boolean]);
    }, { threshold: [0.25, 0.5, 0.75] });
    elements.forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, [area, size]);

  // With the loop on demand (no motion), scrolling and a change to `animate` must still redraw.
  useEffect(() => {
    const redraw = () => invalidate();
    redraw();
    window.addEventListener('scroll', redraw, { passive: true });
    return () => window.removeEventListener('scroll', redraw);
  }, [animate, invalidate]);

  useFrame(({ camera }) => {
    camera.position.y = cameraY(window.scrollY, size);
  });

  return (
    <>
      {herd.map((piggie, index) => (
        visible[index] && targets.current[index].scale > 0.001 ? <Piggie
          key={piggie.id}
          coat={piggie.coat}
          position={[targets.current[index].x, targets.current[index].y, 0]}
          rotationY={ROTATIONS_Y[index]}
          scale={targets.current[index].scale}
          seed={index * 2.1}
          animate={animate}
          night={night}
        /> : null
      ))}
    </>
  );
}

/** The Herd's scene: soft lighting that follows Day/Night, and the two Piggies. */
export default function HerdScene() {
  const [lighting, setLighting] = useState(readPageLighting);
  const animate = useMotionAllowed();
  const [night, setNight] = useState(() => document.documentElement.dataset.mood === 'night');

  useEffect(() => {
    const observer = new MutationObserver(() => {
      setLighting(readPageLighting());
      setNight(document.documentElement.dataset.mood === 'night');
    });
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-mood'],
    });
    return () => observer.disconnect();
  }, []);

  return (
    <Canvas
      // Without motion the Piggies hold still, so the scene draws only when something changes.
      frameloop={animate ? 'always' : 'demand'}
      dpr={[1, 2]}
      camera={{ position: [0, 0, CAMERA.z], fov: CAMERA.fov }}
      // Canvas defaults its wrapper to pointer-events: auto when it has no event source.
      style={{ pointerEvents: 'none' }}
    >
      <hemisphereLight args={[lighting.sky, lighting.ground, lighting.ambientIntensity]} />
      <directionalLight
        color={lighting.key}
        intensity={lighting.keyIntensity}
        position={[2, 4, 3]}
      />
      <Stage animate={animate} night={night} />
    </Canvas>
  );
}
