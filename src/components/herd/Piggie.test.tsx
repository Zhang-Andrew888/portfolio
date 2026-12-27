import { act, createRef, type ComponentProps } from 'react';
import { createRoot, type RootStore } from '@react-three/fiber';
import { Mesh, MeshBasicMaterial, Vector3, type Object3D, type WebGLRenderer } from 'three';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import Piggie from './Piggie';
import { PIGGIE_FOOTPRINT_RADIUS, type PiggieActivity } from './behavior';
import { MODEL_SCALE, type Mochi } from '../mochi/rig';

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
    store = root.render(<Piggie coat="original" {...props} />);
  });
  store.getState().advance(seconds);
  const piggie = store.getState().scene.children[0];
  piggie.updateMatrixWorld(true);
  return piggie;
}

function advance(piggie: Object3D, from: number, to: number) {
  for (let frame = Math.round(from * 60) + 1; frame <= Math.round(to * 60); frame++) {
    store.getState().advance(frame / 60);
  }
  piggie.updateMatrixWorld(true);
}

const part = (piggie: Object3D, name: string) => piggie.getObjectByName(name)!;

/** A hidden group hides its meshes too. */
function shown(object: Object3D): boolean {
  return object.visible && (!object.parent || shown(object.parent));
}

/** The pose of everything a Visitor can see move. */
function pose(piggie: Object3D) {
  const transforms: number[] = [];
  piggie.traverse((object) => {
    if (object instanceof Mesh && shown(object)) transforms.push(...object.matrixWorld.elements);
  });
  return transforms;
}

describe('Piggie', () => {
  it('stands at its position, scaled to the Cage Floor, with its nose along the heading', async () => {
    const piggie = await draw({ animate: true, activity: 'idle', position: [2, 0, -1], heading: 0, scale: 0.5 });
    const walker = part(piggie, 'walker');
    expect(walker.position.toArray()).toEqual([2, 0, -1]);
    expect(walker.scale.x).toBe(MODEL_SCALE * 0.5);
    const nose = part(piggie, 'head').getWorldPosition(new Vector3());
    expect(nose.x).toBeGreaterThan(2);
    expect(nose.z).toBeCloseTo(-1, 1);
  });

  it('turns towards a new heading over several frames, and at once when motion is off', async () => {
    let piggie = await draw({ animate: true, activity: 'walk', heading: 0 }, 1);
    piggie = await draw({ animate: true, activity: 'walk', heading: Math.PI }, 1.05);
    const turning = part(piggie, 'walker').rotation.y;
    expect(turning).not.toBeCloseTo(Math.PI * 1.5);
    advance(piggie, 1.05, 2.5);
    expect(part(piggie, 'walker').rotation.y).toBeCloseTo(Math.PI * 1.5);
    piggie = await draw({ animate: false, activity: 'idle', heading: 0 }, 3);
    expect(part(piggie, 'walker').rotation.y).toBeCloseTo(Math.PI / 2);
  });

  it('settles down and bows its head for a nap', async () => {
    const piggie = await draw({ animate: false, activity: 'idle' });
    const restHead = part(piggie, 'head').rotation.x;
    const napping = await draw({ animate: true, activity: 'nap' }, 2);
    advance(napping, 2, 4);
    expect(part(napping, 'body').scale.y).toBeLessThan(0.9);
    expect(part(napping, 'head').rotation.x).toBeGreaterThan(restHead + 0.1);
  });

  it('dips its head while munching, without a carrot', async () => {
    const piggie = await draw({ animate: false, activity: 'idle' });
    const restHead = part(piggie, 'head').rotation.x;
    const munching = await draw({ animate: true, activity: 'munch' }, 2);
    advance(munching, 2, 3);
    expect(part(munching, 'head').rotation.x).toBeGreaterThan(restHead + 0.1);
    expect(part(munching, 'carrot').visible).toBe(false);
  });

  it('bobs its body only while it is covering ground', async () => {
    const position: [number, number, number] = [0, 0, 0];
    const piggie = await draw({ animate: true, activity: 'walk', position }, 0);
    const heights = () => Array.from({ length: 90 }, (_, frame) => {
      store.getState().advance(frame / 60);
      return part(piggie, 'body').position.y;
    });
    expect(Math.max(...heights())).toBe(0);
    const walked = Array.from({ length: 90 }, (_, frame) => {
      position[0] += 0.004;
      store.getState().advance(1.5 + frame / 60);
      return part(piggie, 'body').position.y;
    });
    expect(Math.max(...walked) - Math.min(...walked)).toBeGreaterThan(0.02);
  });

  it('holds one rest pose for every activity when motion is off', async () => {
    const rest = pose(await draw({ animate: false, activity: 'idle' }));
    for (const activity of ['nap', 'munch', 'walk', 'idle'] as const) {
      const moving = await draw({ animate: true, activity }, 2);
      advance(moving, 2, 3);
      expect(pose(await draw({ animate: false, activity }, 13.1))).toEqual(rest);
    }
  });

  it.each<PiggieActivity>(['idle', 'walk', 'munch', 'nap'])(
    'keeps the %s Piggie within its footprint and on top of the floor',
    async (activity) => {
      const piggie = await draw({ animate: true, activity }, 0);
      const point = new Vector3();
      let radius = 0;
      let bottom = Infinity;
      for (let frame = 0; frame <= 8 * 10; frame++) {
        advance(piggie, (frame - 1) / 10, frame / 10);
        piggie.traverse((object) => {
          // Contact shadows are soft edges on the floor, not part of the Piggie.
          if (!(object instanceof Mesh) || !shown(object) || object.material instanceof MeshBasicMaterial) return;
          const vertices = object.geometry.getAttribute('position');
          for (let index = 0; index < vertices.count; index += 3) {
            point.fromBufferAttribute(vertices, index).applyMatrix4(object.matrixWorld);
            radius = Math.max(radius, Math.hypot(point.x, point.z));
            bottom = Math.min(bottom, point.y);
          }
        });
      }
      expect(radius).toBeLessThanOrEqual(PIGGIE_FOOTPRINT_RADIUS);
      expect(bottom).toBeGreaterThanOrEqual(-0.03);
    },
  );

  it('plays a petting from the next frame, however long ago the last one was', async () => {
    const ref = createRef<Mochi>();
    const piggie = await draw({ animate: true, activity: 'idle', ref }, 1);
    const lifted = () => part(piggie, 'walker').children[0].position.y;
    ref.current!.pet();
    expect(ref.current!.busy()).toBe(true);
    store.getState().advance(600);
    store.getState().advance(600.3);
    expect(lifted()).toBeGreaterThan(0);
    expect(ref.current!.busy()).toBe(true);
    store.getState().advance(603);
    expect(lifted()).toBe(0);
    expect(ref.current!.busy()).toBe(false);
  });
});
