import { useEffect, useMemo, type RefObject } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { HalfFloatType, NeutralToneMapping, PMREMGenerator, Vector3, WebGLRenderTarget, type WebGLRenderer, type Fog } from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { HorizontalTiltShiftShader } from 'three/addons/shaders/HorizontalTiltShiftShader.js';
import { VerticalTiltShiftShader } from 'three/addons/shaders/VerticalTiltShiftShader.js';
import Clouds from './Clouds';
import DoorHit, { DOOR } from './DoorHit';
import Sky from './Sky';
import { journeyAt, restingAt } from './journey';
import { Moving, useMotionSetting, useMoving } from './moving';
import Ambient from './models/Ambient';
import GuineaPigs from './models/GuineaPigs';
import Houses from './models/Houses';
import Landmarks from './models/Landmarks';
import Sea from './models/Sea';
import Square from './models/Square';
import Terrain from './models/Terrain';
import { useScrollProgress } from './useScrollProgress';

const HAZE = '#cfe8f5';

/** The view from just outside the library door. */
const AT_DOOR = { camera: new Vector3(DOOR[0], 1, 1.6), target: new Vector3(DOOR[0], 0.9, DOOR[2]) };

interface SceneProps {
  door: RefObject<{ value: number }>;
  onEnter(): void;
}
const FOG = [130, 420] as const;

/** Software renderers cannot afford shadows and blur. */
export function isSoftware(gl: WebGLRenderer): boolean {
  const context = gl.getContext();
  const info = context.getExtension('WEBGL_debug_renderer_info');
  return !!info && /swiftshader|llvmpipe|software/i.test(String(context.getParameter(info.UNMASKED_RENDERER_WEBGL)));
}


/** Soft studio reflections, so the paint looks glossy like a toy. */
export function Gloss() {
  const { gl, scene } = useThree();
  useEffect(() => {
    const generator = new PMREMGenerator(gl);
    const target = generator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = target.texture;
    scene.environmentIntensity = 0.4;
    return () => {
      scene.environment = null;
      target.dispose();
      generator.dispose();
    };
  }, [gl, scene]);
  return null;
}

/** Blurs the top and bottom of the picture, so the town looks miniature. */
function TiltShift() {
  const { gl, scene, camera, size, viewport } = useThree();
  const passes = useMemo(() => {
    const composer = new EffectComposer(gl, new WebGLRenderTarget(1, 1, { samples: 4, type: HalfFloatType }));
    const horizontal = new ShaderPass(HorizontalTiltShiftShader);
    const vertical = new ShaderPass(VerticalTiltShiftShader);
    composer.addPass(new RenderPass(scene, camera));
    composer.addPass(horizontal);
    composer.addPass(vertical);
    composer.addPass(new OutputPass());
    return { composer, horizontal, vertical };
  }, [gl, scene, camera]);

  useEffect(() => {
    passes.composer.setPixelRatio(viewport.dpr);
    passes.composer.setSize(size.width, size.height);
    passes.horizontal.uniforms.h.value = 3 / size.width;
    passes.vertical.uniforms.v.value = 3 / size.height;
    passes.horizontal.uniforms.r.value = 0.45;
    passes.vertical.uniforms.r.value = 0.45;
  }, [passes, size, viewport.dpr]);
  useEffect(() => () => passes.composer.dispose(), [passes]);

  useFrame(() => passes.composer.render(), 1);
  return null;
}

function CameraRig({ door }: Pick<SceneProps, 'door'>) {
  const moving = useMoving();
  const progress = useScrollProgress(moving);
  const target = useMemo(() => new Vector3(), []);

  useFrame(({ camera, size, scene }) => {
    const frame = (moving ? journeyAt : restingAt)(progress.current);
    camera.position.set(...frame.camera);
    target.set(...frame.target);
    // Narrow screens back away so the same things stay in view.
    const aspect = size.width / size.height;
    const back = aspect < 1.4 ? 1 + (1.4 / aspect - 1) * 0.6 : 1;
    camera.position.sub(target).multiplyScalar(back).add(target);
    // The haze backs away with the camera.
    const fog = scene.fog as Fog;
    fog.near = FOG[0] * back;
    fog.far = FOG[1] * back;
    camera.position.lerp(AT_DOOR.camera, door.current.value);
    target.lerp(AT_DOOR.target, door.current.value);
    camera.lookAt(target);
    document.documentElement.dataset.stage = frame.stage;
  });
  return null;
}

function World({ door, onEnter }: SceneProps) {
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
      <CameraRig door={door} />
      <DoorHit onEnter={onEnter} />
      <Square />
      <Terrain />
      <Houses />
      <Landmarks />
      <Sea />
      <GuineaPigs />
      <Ambient />
      <Clouds />
      {!software && <TiltShift />}
    </>
  );
}

export default function TownScene({ onLost, paused, door, onEnter }: SceneProps & { onLost(): void; paused: boolean }) {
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
        <World door={door} onEnter={onEnter} />
      </Moving.Provider>
    </Canvas>
  );
}
