import { useEffect, useMemo, useRef, type RefObject } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Color, HalfFloatType, NeutralToneMapping, Vector3, WebGLRenderTarget, type DirectionalLight, type Fog, type HemisphereLight } from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { report } from '../loader/progress';
import Clouds from './Clouds';
import { PLACES, PLACE_IDS, type PlaceId } from './buildings';
import DoorHit from './DoorHit';
import { farewellAt, type Farewell } from './farewell';
import Sky, { HAZE } from './Sky';
import { backAway, journeyAt, LENGTH, restingProgress, type Stage } from './journey';
import { Moving, useMotionSetting, useMoving } from './moving';
import Ambient from './models/Ambient';
import GuineaPigs from './models/GuineaPigs';
import Houses from './models/Houses';
import Landmarks from './models/Landmarks';
import Railway from './models/Railway';
import Sea from './models/Sea';
import Square from './models/Square';
import Terrain from './models/Terrain';
import { Gloss, isSoftware } from './rendering';
import { useScrollProgress } from './useScrollProgress';
import type { Approach } from './useVisit';

const SUN = { day: new Color('#ffe2b0'), golden: new Color('#ffb765') };
const AIR = { day: new Color('#dff1ff'), golden: new Color('#ffe0c2') };
/** Where the haze starts and where it hides everything. */
const FOG = [130, 420] as const;
/** How many screens of scrolling it takes the welcome to fade. */
const WELCOME_FADE = 0.35;

interface SceneProps {
  door: RefObject<Approach>;
  onEnter(place: PlaceId): void;
  onStage(stage: Stage): void;
}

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

/** Reports the town as drawn once the first frame is behind it. */
function FirstDraw() {
  const frames = useRef(0);
  useFrame(() => {
    if (frames.current > 1) return;
    frames.current += 1;
    if (frames.current === 2) report('drawn');
  });
  return null;
}

/** The sunlight, which turns golden at the end but never moves, so shadows stay put. */
function Daylight({ farewell, shadows }: { farewell: RefObject<Farewell>; shadows: boolean }) {
  const sun = useRef<DirectionalLight>(null);
  const air = useRef<HemisphereLight>(null);

  useFrame(({ scene }) => {
    const { golden } = farewell.current;
    sun.current!.color.lerpColors(SUN.day, SUN.golden, golden);
    air.current!.color.lerpColors(AIR.day, AIR.golden, golden);
    (scene.fog as Fog).color.lerpColors(HAZE.day, HAZE.golden, golden);
  });

  return (
    <>
      <hemisphereLight ref={air} args={[AIR.day, '#c99a6b', 0.9]} />
      <directionalLight
        ref={sun}
        position={[-36, 56, 40]}
        color={SUN.day}
        intensity={2.4}
        castShadow={shadows}
        shadow-mapSize={[4096, 4096]}
        shadow-camera-left={-56}
        shadow-camera-right={56}
        shadow-camera-top={48}
        shadow-camera-bottom={-48}
        shadow-bias={-0.0004}
        shadow-normalBias={0.04}
        shadow-radius={3}
      />
    </>
  );
}

function CameraRig({ door, farewell, onStage }: Pick<SceneProps, 'door' | 'onStage'> & { farewell: RefObject<Farewell> }) {
  const moving = useMoving();
  const progress = useScrollProgress(moving);
  const target = useMemo(() => new Vector3(), []);
  const point = useMemo(() => new Vector3(), []);
  const stage = useRef<Stage>(null);
  const welcome = useRef('');

  useEffect(() => () => void document.documentElement.style.removeProperty('--town-welcome'), []);

  useFrame(({ camera, size, scene }) => {
    const at = moving ? progress.current : restingProgress(progress.current);
    const frame = journeyAt(at);
    farewell.current = farewellAt(at);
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
    const opacity = Math.max(0, 1 - (progress.current * LENGTH) / WELCOME_FADE).toFixed(3);
    if (welcome.current !== opacity) {
      welcome.current = opacity;
      document.documentElement.style.setProperty('--town-welcome', opacity);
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
  const farewell = useRef(farewellAt(0));
  const setDpr = useThree((state) => state.setDpr);

  useEffect(() => {
    if (software) setDpr(0.5);
  }, [software, setDpr]);

  return (
    <>
      <Sky farewell={farewell} />
      <fog attach="fog" args={[HAZE.day, ...FOG]} />
      <Gloss />
      <Daylight farewell={farewell} shadows={!software} />
      <CameraRig door={door} farewell={farewell} onStage={onStage} />
      {PLACE_IDS.map((place) => (
        <DoorHit key={place} place={place} onEnter={onEnter} />
      ))}
      <Square />
      <Terrain />
      <Houses />
      <Landmarks />
      <Railway />
      <Sea />
      <GuineaPigs />
      <Ambient />
      <Clouds farewell={farewell} />
      {!software && <Finish />}
      <FirstDraw />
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
