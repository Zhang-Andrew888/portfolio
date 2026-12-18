import { useEffect, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { herdSchema } from '../../content/schemas';
import herdData from '../../data/herd.json';
import Piggie from './Piggie';
import { readPageLighting } from './lighting';
import { CAMERA, cameraY, herdStage, pageRect, unitsPerPixel, type Rect } from './stage';
import { assignPiggieTarget, piggieForPlace, settleSpot, type PiggieTarget } from './settleSpot';
import { planSafeTrajectory } from './trajectory';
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

function pagePoint(target: PiggieTarget, viewport: { width: number; height: number }): { x: number; y: number; scale: number } {
  const unit = unitsPerPixel(viewport.height);
  return {
    x: viewport.width / 2 + target.x / unit,
    y: viewport.height / 2 - target.y / unit,
    scale: target.scale,
  };
}

function trajectoryInWorld(
  route: ReturnType<typeof planSafeTrajectory>,
  viewport: { width: number; height: number },
) {
  if (!route) return undefined;
  const unit = unitsPerPixel(viewport.height);
  return route.map((point) => ({
    x: (point.x - viewport.width / 2) * unit,
    y: (viewport.height / 2 - point.y) * unit,
    scale: point.scale,
  }));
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
  const [piggies, setPiggies] = useState<[PiggieTarget, PiggieTarget]>([HIDDEN, HIDDEN]);
  const poses = useRef<[{ x: number; y: number; scale: number } | null, { x: number; y: number; scale: number } | null]>([null, null]);

  useEffect(() => {
    if (area) {
      const stage = herdStage(area, size);
      const hutch = document.getElementById('hutch');
      const column = hutch ? contentBounds(hutch) : undefined;
      setPiggies([
        { x: stage.xs[0], y: stage.y, scale: stage.scale, visible: true, column, placeId: 'hutch' },
        { x: stage.xs[1], y: stage.y, scale: stage.scale, visible: true, column, placeId: 'hutch' },
      ]);
    }
  }, [area, size]);

  useEffect(() => {
    const elements = PLACES.map(({ id }) => document.getElementById(id)).filter(
      (element): element is HTMLElement => Boolean(element),
    );
    const allColumns = elements.map(contentBounds);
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
          const hutchStage = herdStage(area, size);
          const target = {
            x: hutchStage.xs[piggieIndex],
            y: hutchStage.y,
            scale: hutchStage.scale,
            visible: hutchStage.scale > 0,
            column: contentBounds(section),
            placeId: 'hutch',
          };
          setPiggies((current) => {
            if (current[piggieIndex].placeId === 'hutch' && current[piggieIndex].visible) return current;
            const origin = { ...current[piggieIndex], ...poses.current[piggieIndex] };
            const route = origin.visible && origin.column
              ? planSafeTrajectory(
                  pagePoint(origin, size),
                  pagePoint(target, size),
                  size,
                  origin.column,
                  target.column,
                  allColumns,
                )
              : null;
            return assignPiggieTarget(current, piggieIndex, {
              ...target,
              trajectory: trajectoryInWorld(route, size),
            });
          });
        }
        return;
      }
      const sectionRect = section.getBoundingClientRect();
      const content = contentBounds(section);
      const target = settleSpot(
        { left: sectionRect.left, right: sectionRect.right, top: sectionRect.top, bottom: sectionRect.bottom },
        size,
        { ...content, top: content.top - window.scrollY, bottom: content.bottom - window.scrollY, left: content.left - window.scrollX, right: content.right - window.scrollX },
      );
      const destination: PiggieTarget = target.visible
        ? {
            ...viewportTarget(target, size, window.scrollY),
            column: content,
            placeId: section.id,
          }
        : HIDDEN;
      setPiggies((current) =>
        current[piggieIndex].placeId === section.id && current[piggieIndex].visible
          ? current
          : assignPiggieTarget(current, piggieIndex, (() => {
              const origin = { ...current[piggieIndex], ...poses.current[piggieIndex] };
              if (!destination.visible || !origin.visible || !origin.column) return destination;
              const route = planSafeTrajectory(
                pagePoint(origin, size),
                pagePoint(destination, size),
                size,
                origin.column,
                content,
                allColumns,
              );
              return route
                ? { ...destination, trajectory: trajectoryInWorld(route, size) }
                : HIDDEN;
            })()),
      );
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
        piggies[index].visible && piggies[index].scale > 0.001 ? <Piggie
          key={piggie.id}
          coat={piggie.coat}
          position={[piggies[index].x, piggies[index].y, 0]}
          rotationY={ROTATIONS_Y[index]}
          scale={piggies[index].scale}
          seed={index * 2.1}
          animate={animate}
          night={night}
          trajectory={piggies[index].trajectory}
          onPose={(pose) => { poses.current[index] = pose; }}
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
