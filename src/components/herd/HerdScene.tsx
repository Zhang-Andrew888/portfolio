import { useEffect, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { herdSchema } from '../../content/schemas';
import herdData from '../../data/herd.json';
import Piggie from './Piggie';
import { readPageLighting } from './lighting';
import { CAMERA, cameraY, herdStage, pageRect, type Rect } from './stage';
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
function Stage({ animate }: { animate: boolean }) {
  const size = useThree((state) => state.size);
  const invalidate = useThree((state) => state.invalidate);
  const area = useHerdArea();
  const stage = area ? herdStage(area, size) : null;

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

  if (!stage) return null;

  return (
    <>
      {herd.map((piggie, index) => (
        <Piggie
          key={piggie.id}
          coat={piggie.coat}
          position={[stage.xs[index], stage.y, 0]}
          rotationY={ROTATIONS_Y[index]}
          scale={stage.scale}
          seed={index * 2.1}
          animate={animate}
        />
      ))}
    </>
  );
}

/** The Herd's scene: soft lighting that follows Day/Night, and the two Piggies. */
export default function HerdScene() {
  const [lighting, setLighting] = useState(readPageLighting);
  const animate = useMotionAllowed();

  useEffect(() => {
    const observer = new MutationObserver(() => setLighting(readPageLighting()));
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
      <Stage animate={animate} />
    </Canvas>
  );
}
