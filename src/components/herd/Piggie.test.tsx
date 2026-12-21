import { act, type ComponentProps } from 'react';
import { createRoot, extend, type RootStore } from '@react-three/fiber';
import {
  Box3, Group, IcosahedronGeometry, Mesh, MeshStandardMaterial, Vector3,
  type Object3D, type WebGLRenderer,
} from 'three';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import Piggie from './Piggie';
import { PIGGIE_FOOTPRINT_RADIUS, type PiggieActivity } from './behavior';
import { herdSchema } from '../../content/schemas';
import herdData from '../../data/herd.json';

extend({ Group, Mesh, IcosahedronGeometry, MeshStandardMaterial });

const coat = herdSchema.parse(herdData)[0].coat;
let root: ReturnType<typeof createRoot>;
let store: RootStore;

beforeEach(async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('window', { devicePixelRatio: 1 });
  const canvas = { width: 1280, height: 800 } as HTMLCanvasElement;
  // Exercise real React and Fiber, replacing only the GPU, as in PropView.test.tsx.
  const renderer = {
    domElement: canvas,
    render: vi.fn(),
    setPixelRatio: vi.fn(),
    setSize: vi.fn(),
  } as unknown as WebGLRenderer;
  root = createRoot(canvas);
  await root.configure({
    gl: renderer, frameloop: 'never', dpr: 1,
    size: { width: 1280, height: 800, top: 0, left: 0 },
  });
});

afterEach(async () => {
  await act(async () => root.unmount());
  vi.unstubAllGlobals();
});

async function draw(props: Omit<ComponentProps<typeof Piggie>, 'coat'>, seconds = 1) {
  await act(async () => {
    store = root.render(<Piggie coat={coat} {...props} />);
  });
  store.getState().advance(seconds);
  const piggie = store.getState().scene.children[0];
  piggie.updateMatrixWorld(true);
  return piggie;
}

function eyeHeights(piggie: Object3D) {
  const heights: number[] = [];
  piggie.traverse((part) => {
    if (part instanceof Mesh && part.material instanceof MeshStandardMaterial &&
      `#${part.material.color.getHexString()}` === coat.eye) {
      heights.push(new Box3().setFromObject(part, true).getSize(new Vector3()).y);
    }
  });
  return heights;
}

function meshTransforms(piggie: Object3D) {
  const transforms: number[][] = [];
  piggie.traverse((part) => {
    if (part instanceof Mesh) transforms.push([...part.matrixWorld.elements]);
  });
  return transforms;
}

function meshCenter(part: Mesh) {
  return new Box3().setFromObject(part, true).getCenter(new Vector3());
}

/** The nose is the foremost mesh: a Piggie faces +x. */
function noseHeight(piggie: Object3D) {
  let nose: Mesh | undefined;
  let foremost = -Infinity;
  piggie.traverse((part) => {
    if (!(part instanceof Mesh)) return;
    const x = meshCenter(part).x;
    if (x > foremost) {
      foremost = x;
      nose = part;
    }
  });
  return meshCenter(nose!).y;
}

/** The body is the largest mesh; its centre moves with a walk bob, not with breathing. */
function bodyHeight(piggie: Object3D) {
  let body: Mesh | undefined;
  let largest = 0;
  piggie.traverse((part) => {
    if (!(part instanceof Mesh)) return;
    const size = new Box3().setFromObject(part, true).getSize(new Vector3());
    const volume = size.x * size.y * size.z;
    if (volume > largest) {
      largest = volume;
      body = part;
    }
  });
  return meshCenter(body!).y;
}

describe('Piggie activity rendering', () => {
  it('applies the full position, heading and scale each frame without easing', async () => {
    const position: [number, number, number] = [2, 0.8, -1];
    let piggie = await draw({ animate: true, activity: 'walk', position, heading: 1.2, scale: 0.4 });
    expect(piggie.position.toArray()).toEqual(position);
    expect(piggie.rotation.y).toBe(1.2);
    expect(piggie.scale.toArray()).toEqual([0.4, 0.4, 0.4]);
    position[2] = 3;
    piggie.position.set(0, 0, 0);
    store.getState().advance(2);
    expect(piggie.position.toArray()).toEqual(position);
    piggie = await draw({ animate: true, activity: 'idle', position, heading: -0.7, scale: 0.2 }, 3);
    expect(piggie.rotation.y).toBe(-0.7);
    expect(piggie.scale.toArray()).toEqual([0.2, 0.2, 0.2]);
  });

  it('closes both eyes and lowers the body for a nap, then restores the awake rest pose', async () => {
    const rest = await draw({ animate: false, activity: 'idle' });
    const awakeEyes = eyeHeights(rest);
    expect(awakeEyes).toHaveLength(2);
    const restBounds = new Box3().setFromObject(rest, true);
    const restTransforms = meshTransforms(rest);
    const napping = await draw({ animate: true, activity: 'nap' });
    const closedEyes = eyeHeights(napping);
    expect(closedEyes).toHaveLength(2);
    closedEyes.forEach((height, index) => expect(height).toBeLessThan(awakeEyes[index] / 5));
    expect(new Box3().setFromObject(napping, true).max.y).toBeLessThan(restBounds.max.y);

    for (const activity of ['nap', 'munch', 'walk', 'idle'] as const) {
      await draw({ animate: true, activity }, 0.4);
      const still = await draw({ animate: false, activity }, 13.1);
      expect(eyeHeights(still)).toEqual(awakeEyes);
      expect(new Box3().setFromObject(still, true)).toEqual(restBounds);
      expect(meshTransforms(still)).toEqual(restTransforms);
    }
  });

  it('dips the head while munching, lowering the nose from the rest pose', async () => {
    const rest = await draw({ animate: false, activity: 'idle' });
    const restNose = noseHeight(rest);
    const munching = await draw({ animate: true, activity: 'munch' }, 0.4);
    expect(noseHeight(munching)).toBeLessThan(restNose);
  });

  it('bobs the body up and down while walking', async () => {
    const walking = await draw({ animate: true, activity: 'walk' }, 0);
    const startHeight = bodyHeight(walking);
    const heights = [startHeight];
    for (const seconds of [0.15, 0.3, 0.45]) {
      store.getState().advance(seconds);
      walking.updateMatrixWorld(true);
      heights.push(bodyHeight(walking));
    }
    expect(Math.max(...heights) - Math.min(...heights)).toBeGreaterThan(0.02);
  });

  it.each<PiggieActivity>(['idle', 'walk', 'munch', 'nap'])(
    'keeps all %s geometry within the Piggie footprint and above the feet',
    async (activity) => {
      const piggie = await draw({ animate: true, activity });
      const point = new Vector3();
      let radius = 0;
      let bottom = Infinity;
      for (let frame = 0; frame <= 8 * 60; frame++) {
        store.getState().advance(frame / 60);
        piggie.updateMatrixWorld(true);
        piggie.traverse((part) => {
          if (!(part instanceof Mesh)) return;
          const vertices = part.geometry.getAttribute('position');
          for (let index = 0; index < vertices.count; index++) {
            point.fromBufferAttribute(vertices, index).applyMatrix4(part.matrixWorld);
            radius = Math.max(radius, Math.hypot(point.x, point.z));
            bottom = Math.min(bottom, point.y);
          }
        });
      }
      expect(radius).toBeLessThanOrEqual(PIGGIE_FOOTPRINT_RADIUS);
      expect(bottom).toBeGreaterThanOrEqual(-0.72);
    },
  );
});
