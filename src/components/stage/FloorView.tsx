import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { View } from '@react-three/drei/web/View';
import { OrthographicCamera, Vector2, Vector4 } from 'three';
import Herd from '../herd/index';
import type { CageFloorSize, HerdState } from './contracts';
import { useFrameActivity } from './FrameScheduler';
import { FLOOR_VIEW_HEIGHT, floorSize } from './floor';
import { readPageLighting } from './lighting';
import { useSectionVisibility } from './useSectionVisibility';

/** Farther than the Cage Prop cameras (3.6), so the Herd reads as background. */
const FLOOR_DISTANCE = 10;
const FLOOR_ELEVATION = 0.35;
/** Softens the shared daylight so the floor sits behind the Cage Props. */
const FLOOR_CONTRAST = 0.75;

type ManualOrtho = OrthographicCamera & { manual: boolean };

function isOnScreen(floor: HTMLElement): boolean {
  const box = floor.getBoundingClientRect();
  return box.width > 0 && box.height > 0 && box.bottom > 0 && box.right > 0
    && box.top < window.innerHeight && box.left < window.innerWidth;
}

function readFloorBox(floor: HTMLElement): { cssWidth: number; cssHeight: number; size: CageFloorSize } {
  const box = floor.getBoundingClientRect();
  return { cssWidth: box.width, cssHeight: box.height, size: floorSize(box.width, box.height) };
}

function applyFloorFrustum(camera: ManualOrtho, cssWidth: number, cssHeight: number) {
  const aspect = cssHeight > 0 ? cssWidth / cssHeight : 1;
  const halfHeight = FLOOR_VIEW_HEIGHT / 2;
  const halfWidth = halfHeight * aspect;
  camera.left = -halfWidth;
  camera.right = halfWidth;
  camera.top = halfHeight;
  camera.bottom = -halfHeight;
  camera.updateProjectionMatrix();
}

interface FloorViewProps {
  /** The Cage Floor whose box this view draws into. */
  floor: HTMLElement;
  /** Wheek at Me: its visibility drives `inView` for the Herd. */
  section: Element | null;
  /** False under reduced motion: the Herd is drawn still. */
  motion: boolean;
}

/** The floor's own orthographic camera: four world units fill the Cage Floor's CSS height. */
function FloorCamera({ cssWidth, cssHeight }: { cssWidth: number; cssHeight: number }) {
  const camera = useMemo(() => {
    const next = new OrthographicCamera(-2, 2, 2, -2, 0.1, 80) as ManualOrtho;
    // drei's View rewrites a default ortho frustum to CSS pixels unless `manual` is set.
    // https://github.com/pmndrs/drei/blob/master/src/web/View.tsx
    next.manual = true;
    return next;
  }, []);
  const { set, get } = useThree();

  useLayoutEffect(() => {
    applyFloorFrustum(camera, cssWidth, cssHeight);
    camera.position.set(
      0,
      FLOOR_DISTANCE * Math.sin(FLOOR_ELEVATION),
      FLOOR_DISTANCE * Math.cos(FLOOR_ELEVATION),
    );
    camera.lookAt(0, 0.35, 0);
    camera.updateMatrixWorld();
  }, [camera, cssWidth, cssHeight]);

  useLayoutEffect(() => {
    const previous = get().camera;
    set({ camera });
    return () => set({ camera: previous });
  }, [camera, get, set]);

  return null;
}

/** Shared daylight, turned down so the Cage Floor is lower in contrast than the Prop Slot views. */
function FloorDaylight() {
  const light = useMemo(readPageLighting, []);
  return (
    <>
      <hemisphereLight args={[light.sky, light.ground, light.ambientIntensity * FLOOR_CONTRAST]} />
      <directionalLight
        color={light.key}
        intensity={light.keyIntensity * FLOOR_CONTRAST}
        position={[2, 4, 3]}
      />
    </>
  );
}

/** Draws the Herd on the Cage Floor and writes `data-herd-state` from its callback. */
function FloorScene({ floor, section, motion }: FloorViewProps) {
  const { gl, scene } = useThree();
  const [{ cssWidth, cssHeight, size }, setBox] = useState(() => readFloorBox(floor));
  const [inView, setInView] = useState(false);
  const herdState = useRef<HerdState | null>(null);
  const markDirty = useFrameActivity(() => ({
    popping: false,
    animatingOnScreen: isOnScreen(floor)
      && (herdState.current === 'arriving' || herdState.current === 'lingering'),
  }));

  const onStateChange = useCallback((state: HerdState) => {
    herdState.current = state;
    if (floor.dataset.herdState !== state) floor.dataset.herdState = state;
    markDirty();
  }, [floor, markDirty]);

  useSectionVisibility(section, (next) => {
    setInView(next);
    markDirty();
  });

  useLayoutEffect(() => {
    const previous = scene.onAfterRender;
    const scissor = new Vector4();
    const canvasSize = new Vector2();
    scene.onAfterRender = (...args) => {
      previous.apply(scene, args);
      if (!scene.visible) return;
      gl.getScissor(scissor);
      gl.getSize(canvasSize);
      const canvas = gl.domElement.getBoundingClientRect();
      floor.dataset.drawnBox = [
        canvas.left + scissor.x * canvas.width / canvasSize.x,
        canvas.top + (canvasSize.y - scissor.y - scissor.w) * canvas.height / canvasSize.y,
        scissor.z * canvas.width / canvasSize.x,
        scissor.w * canvas.height / canvasSize.y,
      ].map(Math.round).join(' ');
    };
    return () => {
      scene.onAfterRender = previous;
      delete floor.dataset.drawnBox;
    };
  }, [floor, gl, scene]);

  useEffect(() => {
    const measure = () => {
      setBox(readFloorBox(floor));
      markDirty();
    };
    measure();
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure);
    observer?.observe(floor);
    window.addEventListener('resize', measure);
    window.visualViewport?.addEventListener('resize', measure);
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', measure);
      window.visualViewport?.removeEventListener('resize', measure);
    };
  }, [floor, markDirty]);

  useEffect(() => () => {
    delete floor.dataset.herdState;
  }, [floor]);

  useFrame(() => {
    scene.visible = !document.hidden && isOnScreen(floor);
  });

  return (
    <>
      <FloorCamera cssWidth={cssWidth} cssHeight={cssHeight} />
      <FloorDaylight />
      <Herd floor={size} motion={motion} inView={inView} onStateChange={onStateChange} />
    </>
  );
}

/** A drei View tracking the Cage Floor, so the Herd is drawn there and clipped to it. */
export default function FloorView(props: FloorViewProps) {
  const track = useMemo(() => ({ current: props.floor }), [props.floor]);
  const [onScreen, setOnScreen] = useState(() => !document.hidden && isOnScreen(props.floor));
  useEffect(() => {
    let previous = !document.hidden && isOnScreen(props.floor);
    setOnScreen(previous);
    const measure = () => {
      const next = !document.hidden && isOnScreen(props.floor);
      if (next === previous) return;
      previous = next;
      setOnScreen(next);
    };
    const observer = typeof IntersectionObserver === 'undefined' ? null : new IntersectionObserver(measure);
    observer?.observe(props.floor);
    window.addEventListener('scroll', measure, { passive: true });
    window.addEventListener('resize', measure);
    window.visualViewport?.addEventListener('resize', measure);
    document.addEventListener('visibilitychange', measure);
    return () => {
      observer?.disconnect();
      window.removeEventListener('scroll', measure);
      window.removeEventListener('resize', measure);
      window.visualViewport?.removeEventListener('resize', measure);
      document.removeEventListener('visibilitychange', measure);
    };
  }, [props.floor]);
  return (
    <View track={track} visible={onScreen}>
      <FloorScene {...props} />
    </View>
  );
}
