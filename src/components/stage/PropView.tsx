import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { View } from '@react-three/drei/web/View';
import { CanvasTexture, PerspectiveCamera, Vector2, Vector4, type Group } from 'three';
import { CAGE_PROPS } from '../props/registry';
import type { SectionId } from '../../data/sections';
import type { PropFraming, PropState } from './contracts';
import Daylight from './Daylight';
import { useFrameActivity } from './FrameScheduler';
import { PROP_FOV } from './framing';
import { popStep, popTransform } from './pop';
import { useSectionVisibility } from './useSectionVisibility';

const POP_SECONDS = 0.6;
const SINK_SECONDS = 0.4;

function isOnScreen(slot: HTMLElement): boolean {
  const box = slot.getBoundingClientRect();
  return box.width > 0 && box.height > 0 && box.bottom > 0 && box.right > 0
    && box.top < window.innerHeight && box.left < window.innerWidth;
}

interface PropViewProps {
  id: SectionId;
  /** The Prop Slot whose box this view draws into. */
  slot: HTMLElement;
  /** The Section that holds the slot: its visibility drives the pop-up. */
  section: Element | null;
  /** False under reduced motion: the Cage Prop is drawn still, with no pop-up. */
  motion: boolean;
}

/** The view's own camera, placed from the Cage Prop's framing and made the default inside this view. */
function ViewCamera({ framing }: { framing: PropFraming }) {
  const camera = useMemo(() => new PerspectiveCamera(PROP_FOV, 1, 0.1, 50), []);
  const { set, get } = useThree();

  useLayoutEffect(() => {
    const { distance, elevation, lookAt } = framing;
    camera.position.set(
      lookAt[0],
      lookAt[1] + distance * Math.sin(elevation),
      lookAt[2] + distance * Math.cos(elevation),
    );
    camera.lookAt(lookAt[0], lookAt[1], lookAt[2]);
    camera.updateMatrixWorld();
  }, [camera, framing]);

  useLayoutEffect(() => {
    const previous = get().camera;
    set({ camera });
    return () => set({ camera: previous });
  }, [camera, get, set]);

  return null;
}

let shadowTexture: CanvasTexture | null = null;

/** A soft dark disc that fades to nothing at its edge, drawn once and shared by every view. */
function getShadowTexture(): CanvasTexture {
  if (!shadowTexture) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 64;
    const context = canvas.getContext('2d');
    if (context) {
      const fade = context.createRadialGradient(32, 32, 0, 32, 32, 32);
      fade.addColorStop(0, 'rgba(60, 40, 20, 0.45)');
      fade.addColorStop(1, 'rgba(60, 40, 20, 0)');
      context.fillStyle = fade;
      context.fillRect(0, 0, 64, 64);
    }
    shadowTexture = new CanvasTexture(canvas);
  }
  return shadowTexture;
}

/** The gentle shadow under a Cage Prop. It sits in the pop-up group, so it rises and grows with the prop. */
function ContactShadow() {
  return (
    <mesh position={[0, 0.002, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[1.8, 1.8]} />
      <meshBasicMaterial map={getShadowTexture()} transparent depthWrite={false} />
    </mesh>
  );
}

/** One Cage Prop with its lighting, shadow and pop-up. Writes the slot's `data-prop-state`. */
function PropScene({ id, slot, section, motion }: PropViewProps) {
  const { Component, framing } = CAGE_PROPS[id];
  const { gl, scene } = useThree();
  const group = useRef<Group>(null);
  const sim = useRef<{ state: PropState; progress: number }>({ state: 'hidden', progress: 0 });
  const motionRef = useRef(motion);
  motionRef.current = motion;
  const [shown, setShown] = useState(false);
  const lastTick = useRef(0);
  const settleTimer = useRef(0);
  const markDirty = useFrameActivity(() => ({
    popping: isOnScreen(slot) && (sim.current.state === 'popping' || sim.current.state === 'sinking'),
    animatingOnScreen: isOnScreen(slot) && inViewRef.current
      && (sim.current.state === 'popping' || sim.current.state === 'shown'),
  }));

  useLayoutEffect(() => {
    const previous = scene.onAfterRender;
    const scissor = new Vector4();
    const size = new Vector2();
    // Capture the renderer's actual scissor, not a second measurement of the Prop Slot.
    // https://threejs.org/docs/pages/WebGLRenderer.html#getScissor
    scene.onAfterRender = (...args) => {
      previous.apply(scene, args);
      if (!scene.visible) return;
      gl.getScissor(scissor);
      gl.getSize(size);
      const canvas = gl.domElement.getBoundingClientRect();
      slot.dataset.drawnBox = [
        canvas.left + scissor.x * canvas.width / size.x,
        canvas.top + (size.y - scissor.y - scissor.w) * canvas.height / size.y,
        scissor.z * canvas.width / size.x,
        scissor.w * canvas.height / size.y,
      ].map(Math.round).join(' ');
    };
    return () => {
      scene.onAfterRender = previous;
      delete slot.dataset.drawnBox;
    };
  }, [gl, scene, slot]);

  // Moves the pop-up on by the real time since the last step, so slow frames do not stretch it.
  // Runs on every frame and the moment the Section enters or leaves view, so `data-prop-state`
  // never waits for a frame to be drawn.
  const advance = () => {
    const now = performance.now();
    const dt = (now - lastTick.current) / 1000;
    lastTick.current = now;

    const current = sim.current;
    const allowed = motionRef.current;
    const wantShown = inViewRef.current;
    let state = current.state;
    if (!allowed) state = wantShown ? 'shown' : 'hidden';
    else if (wantShown && (state === 'hidden' || state === 'sinking')) state = 'popping';
    else if (!wantShown && (state === 'shown' || state === 'popping')) state = 'sinking';

    const next = popStep(state, current.progress, dt, allowed);
    sim.current = next;

    const { scale, lift } = popTransform(next.progress);
    if (group.current) {
      group.current.visible = next.progress > 0;
      group.current.scale.setScalar(scale);
      group.current.position.y = lift;
    }
    if (slot.dataset.propState !== next.state) slot.dataset.propState = next.state;
    setShown(wantShown && isOnScreen(slot) && (next.state === 'popping' || next.state === 'shown'));
    window.clearTimeout(settleTimer.current);
    if (next.state === 'popping' || next.state === 'sinking') {
      // Slow frames must not hold back the state a Visitor or a test reads: settle on time.
      const remaining = next.state === 'popping' ? (1 - next.progress) * POP_SECONDS : next.progress * SINK_SECONDS;
      settleTimer.current = window.setTimeout(() => {
        advance();
        if (isOnScreen(slot)) markDirty();
      }, remaining * 1000 + 20);
    }
  };

  useEffect(() => () => window.clearTimeout(settleTimer.current), []);

  const inViewRef = useSectionVisibility(section, () => {
    // Time before this moment belongs to no animation.
    lastTick.current = performance.now();
    advance();
    if (isOnScreen(slot)) markDirty();
  });

  useLayoutEffect(() => {
    slot.dataset.propState = 'hidden';
    return () => {
      delete slot.dataset.propState;
    };
  }, [slot]);

  // A live change of the reduced-motion setting needs one step to settle the pop-up.
  useEffect(() => {
    lastTick.current = performance.now();
    advance();
    markDirty();
  }, [motion]);

  useFrame(() => {
    // drei's off-screen state can trail layout by one frame. Gate geometry before its draw,
    // so that transitional frame is empty and does not replace the last drawn box.
    scene.visible = !document.hidden && isOnScreen(slot);
    if (!document.hidden) advance();
  });

  return (
    <>
      <ViewCamera framing={framing} />
      <Daylight />
      <group ref={group} visible={false}>
        <ContactShadow />
        <Component motion={motion} shown={shown} />
      </group>
    </>
  );
}

/** A drei View tracking one Prop Slot's box, so its Cage Prop is drawn there and clipped to it. */
export default function PropView(props: PropViewProps) {
  const track = useMemo(() => ({ current: props.slot }), [props.slot]);
  const [onScreen, setOnScreen] = useState(() => !document.hidden && isOnScreen(props.slot));
  useEffect(() => {
    let previous = !document.hidden && isOnScreen(props.slot);
    setOnScreen(previous);
    const measure = () => {
      const next = !document.hidden && isOnScreen(props.slot);
      if (next === previous) return;
      previous = next;
      setOnScreen(next);
    };
    const observer = typeof IntersectionObserver === 'undefined' ? null : new IntersectionObserver(measure);
    observer?.observe(props.slot);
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
  }, [props.slot]);
  return (
    <View track={track} visible={onScreen}>
      <PropScene {...props} />
    </View>
  );
}
