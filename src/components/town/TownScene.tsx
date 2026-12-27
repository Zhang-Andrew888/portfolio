import { useEffect, useMemo, useRef, type RefObject } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { HalfFloatType, NeutralToneMapping, Vector3, WebGLRenderTarget, type Fog } from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import Clouds from './Clouds';
import { PLACES, PLACE_IDS, type PlaceId } from './buildings';
import DoorHit from './DoorHit';
import Sky from './Sky';
import { backAway, journeyAt, LENGTH, restingAt, type Stage } from './journey';
import { Moving, useMotionSetting, useMoving } from './moving';
import Ambient from './models/Ambient';
import GuineaPigs from './models/GuineaPigs';
import Houses from './models/Houses';
import Landmarks from './models/Landmarks';
import Sea from './models/Sea';
import Square from './models/Square';
import Terrain from './models/Terrain';
import { Gloss, isSoftware } from './rendering';
import { useScrollProgress } from './useScrollProgress';
import type { Approach } from './useVisit';

const HAZE = '#cfe8f5';

interface SceneProps {
  door: RefObject<Approach>;
  onEnter(place: PlaceId): void;
  onStage(stage: Stage): void;
}
const FOG = [130, 420] as const;

/** Applies the tone mapping to the finished picture, so the sky and clouds get it too. */
function Finish() {
  const { gl, scene, camera, size, viewport } = useThree();
  const composer = useMemo(() => {
    const composer = new EffectComposer(gl, new WebGLRenderTarget(1, 1, { samples: 4, type: HalfFloatType }));
    composer.addPass(new RenderPass(scene, camera));
    composer.addPass(new OutputPass());
    return composer;
  }, [gl, scene, camera]);

  useEffect(() => {
    composer.setPixelRatio(viewport.dpr);
    composer.setSize(size.width, size.height);
  }, [composer, size, viewport.dpr]);
  useEffect(() => () => composer.dispose(), [composer]);

  useFrame(() => composer.render(), 1);
  return null;
}

/** How many screens of scrolling it takes the welcome to fade. */
const WELCOME_FADE = 0.35;

function CameraRig({ door, onStage }: Pick<SceneProps, 'door' | 'onStage'>) {
  const moving = useMoving();
  const progress = useScrollProgress(moving);
  const target = useMemo(() => new Vector3(), []);
  const point = useMemo(() => new Vector3(), []);
  const stage = useRef<Stage>(null);
  const shown = useRef('');

  useEffect(() => () => void document.documentElement.style.removeProperty('--town-welcome'), []);

  useFrame(({ camera, size, scene }) => {
    const frame = (moving ? journeyAt : restingAt)(progress.current);
    camera.position.set(...frame.camera);
    target.set(...frame.target);
    const back = backAway(size.width / size.height);
    camera.position.sub(target).multiplyScalar(back).add(target);
    // The haze backs away with the camera.
    const fog = scene.fog as Fog;
    fog.near = FOG[0] * back;
    fog.far = FOG[1] * back;
    const { threshold } = PLACES[door.current.place];
    camera.position.lerp(point.set(...threshold.camera), door.current.value);
    target.lerp(point.set(...threshold.target), door.current.value);
    camera.lookAt(target);
    // The welcome is gone before the cloud name moves across it.
    const welcome = Math.max(0, 1 - (progress.current * LENGTH) / WELCOME_FADE).toFixed(3);
    if (shown.current !== welcome) {
      shown.current = welcome;
      document.documentElement.style.setProperty('--town-welcome', welcome);
    }
    if (stage.current === frame.stage) return;
    stage.current = frame.stage;
    document.documentElement.dataset.stage = frame.stage;
    onStage(frame.stage);
  });
  return null;
}

function World({ door, onEnter, onStage }: SceneProps) {
  const gl = useThree((state) => state.gl);
  const software = useMemo(() => isSoftware(gl), [gl]);
  const setDpr = useThree((state) => state.setDpr);

  useEffect(() => {
    if (software) setDpr(0.5);
  }, [software, setDpr]);

  return (
    <>
      <Sky haze={HAZE} />
      <fog attach="fog" args={[HAZE, ...FOG]} />
      <Gloss />
      <hemisphereLight args={['#dff1ff', '#c99a6b', 0.9]} />
      <directionalLight
        position={[-36, 56, 40]}
        color="#ffe2b0"
        intensity={2.4}
        castShadow={!software}
        shadow-mapSize={[4096, 4096]}
        shadow-camera-left={-56}
        shadow-camera-right={56}
        shadow-camera-top={48}
        shadow-camera-bottom={-48}
        shadow-bias={-0.0004}
        shadow-normalBias={0.04}
        shadow-radius={3}
      />
      <CameraRig door={door} onStage={onStage} />
      {PLACE_IDS.map((place) => (
        <DoorHit key={place} place={place} onEnter={onEnter} />
      ))}
      <Square />
      <Terrain />
      <Houses />
      <Landmarks />
      <Sea />
      <GuineaPigs />
      <Ambient />
      <Clouds />
      {!software && <Finish />}
    </>
  );
}

export default function TownScene({ onLost, paused, ...props }: SceneProps & { onLost(): void; paused: boolean }) {
  const moving = useMotionSetting();

  return (
    <Canvas
      aria-hidden="true"
      frameloop={paused ? 'never' : 'always'}
      // The page lies over the canvas, so the pointer is read from the body.
      eventSource={document.body}
      eventPrefix="client"
      shadows="percentage"
      dpr={[1, 1.75]}
      camera={{ fov: 28, near: 0.5, far: 900 }}
      style={{ position: 'fixed', inset: 0, zIndex: 0, pointerEvents: 'none' }}
      onCreated={({ gl }) => {
        gl.toneMapping = NeutralToneMapping;
        gl.domElement.addEventListener('webglcontextlost', onLost, { once: true });
        document.documentElement.dataset.town = 'ready';
      }}
    >
      <Moving.Provider value={moving}>
        <World {...props} />
      </Moving.Provider>
    </Canvas>
  );
}
