import { useEffect, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { herdSchema } from '../../content/schemas';
import herdData from '../../data/herd.json';
import Piggie from './Piggie';
import { readPageLighting } from './lighting';
import { CAMERA, cameraY, pageRect, type Rect } from './stage';
import { reservedColumn, type PiggieTarget } from './settleSpot';
import {
  HIDDEN,
  IN_VIEW_THRESHOLDS,
  placeInView,
  retargetOnPlaceInView,
  retargetOnResize,
  type RetargetContext,
} from './retarget';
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
  const scroll = { x: window.scrollX, y: window.scrollY };
  const style = getComputedStyle(section);
  const children = [...section.children].filter((child) => !child.hasAttribute('data-herd-area'));
  return reservedColumn(
    pageRect(section.getBoundingClientRect(), scroll),
    { left: Number.parseFloat(style.paddingLeft) || 0, right: Number.parseFloat(style.paddingRight) || 0 },
    children.map((child) => pageRect(child.getBoundingClientRect(), scroll)),
  );
}

function Stage({ animate, night }: { animate: boolean; night: boolean }) {
  const size = useThree((state) => state.size);
  const invalidate = useThree((state) => state.invalidate);
  const area = useHerdArea();
  const [piggies, setPiggies] = useState<[PiggieTarget, PiggieTarget]>([HIDDEN, HIDDEN]);
  const poses = useRef<[{ x: number; y: number; scale: number } | null, { x: number; y: number; scale: number } | null]>([null, null]);

  /** Every Place's Section and content as the page is laid out now, with the Piggies' current poses. */
  const measure = (): RetargetContext => {
    const places: Record<string, { section: Rect; content: Rect }> = {};
    for (const { id } of PLACES) {
      const element = document.getElementById(id);
      if (!element) continue;
      places[id] = {
        section: pageRect(element.getBoundingClientRect(), { x: window.scrollX, y: window.scrollY }),
        content: contentBounds(element),
      };
    }
    return {
      viewport: size,
      scrollY: window.scrollY,
      hutch: area && places.hutch ? { area, content: places.hutch.content } : null,
      places,
      columns: Object.values(places).map(({ content }) => content),
      poses: poses.current,
    };
  };

  // Whenever the page's size or layout changes, keep each Piggie at its Place and re-plan only what moved.
  useEffect(() => {
    setPiggies((current) => retargetOnResize(current, measure()));
  }, [area, size]);

  // As a Place comes into view the Herd follows: see `retargetOnPlaceInView`.
  useEffect(() => {
    const elements = PLACES.map(({ id }) => document.getElementById(id)).filter(
      (element): element is HTMLElement => Boolean(element),
    );
    const observer = new IntersectionObserver(() => {
      const placeId = placeInView(
        elements.map((element) => {
          const { top, bottom } = element.getBoundingClientRect();
          return { id: element.id, top, bottom };
        }),
        size.height,
      );
      if (!placeId) return;
      setPiggies((current) => retargetOnPlaceInView(current, placeId, measure()));
    }, { threshold: IN_VIEW_THRESHOLDS });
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
          snap={piggies[index].snap}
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
