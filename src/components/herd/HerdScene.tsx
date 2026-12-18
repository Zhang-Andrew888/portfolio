import { useEffect, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { herdSchema } from '../../content/schemas';
import herdData from '../../data/herd.json';
import Piggie from './Piggie';
import { readPageLighting } from './lighting';
import { CAMERA, cameraY, pageRect, type Rect } from './stage';
import { assignPiggieTarget, piggieForPlace, type PiggieTarget } from './settleSpot';
import {
  HIDDEN,
  hutchTarget,
  pagePoint,
  placeTarget,
  retargetOnResize,
  trajectoryInWorld,
} from './retarget';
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

  // Whenever the page's size or layout changes, keep each Piggie at its Place and re-plan only what moved.
  useEffect(() => {
    const places: Record<string, { section: Rect; content: Rect }> = {};
    for (const { id } of PLACES) {
      const element = document.getElementById(id);
      if (!element) continue;
      places[id] = {
        section: pageRect(element.getBoundingClientRect(), { x: window.scrollX, y: window.scrollY }),
        content: contentBounds(element),
      };
    }
    const hutch = places.hutch;
    setPiggies((current) =>
      retargetOnResize(current, {
        viewport: size,
        scrollY: window.scrollY,
        hutch: area && hutch ? { area, content: hutch.content } : null,
        places,
        columns: Object.values(places).map(({ content }) => content),
        poses: poses.current,
      }),
    );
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
          const hutchContent = contentBounds(section);
          const target = hutchTarget(piggieIndex, area, hutchContent, size);
          setPiggies((current) => {
            if (current[piggieIndex].placeId === 'hutch' && current[piggieIndex].visible) return current;
            const origin = { ...current[piggieIndex], ...poses.current[piggieIndex] };
            const route = origin.visible && origin.column
              ? planSafeTrajectory(
                  pagePoint(origin, size),
                  pagePoint(target, size),
                  size,
                  origin.column,
                  hutchContent,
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
      const content = contentBounds(section);
      const destination = placeTarget(
        section.id,
        pageRect(section.getBoundingClientRect(), { x: window.scrollX, y: window.scrollY }),
        content,
        size,
        window.scrollY,
      );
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
