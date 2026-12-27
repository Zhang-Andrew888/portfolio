import { act } from 'react';
import { createRoot, extend, type RootStore } from '@react-three/fiber';
import { Group, Mesh, MeshStandardMaterial, PlaneGeometry, Vector3, type Object3D, type WebGLRenderer } from 'three';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { HerdProps, HerdState } from '../stage/contracts';
import { ARRIVAL_SECONDS } from './behavior';
import Herd, { CageFloorHerd } from './index';

extend({ Group, Mesh, MeshStandardMaterial, PlaneGeometry });

const floor = { width: 12, depth: 2.5 };
let root: ReturnType<typeof createRoot>;
let store: RootStore;

beforeEach(async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('window', { devicePixelRatio: 1 });
  const canvas = { width: 1280, height: 800 } as HTMLCanvasElement;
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

async function draw(props: HerdProps) {
  await act(async () => {
    store = root.render(<CageFloorHerd {...props} />);
  });
}

describe('herd/index.ts', () => {
  it('exports CageFloorHerd as the Herd entry', () => {
    expect(CageFloorHerd).toBeTypeOf('function');
    expect(Herd).toBe(CageFloorHerd);
  });
});

describe('CageFloorHerd', () => {
  it('reports herd state once per change', async () => {
    const seen: HerdState[] = [];
    const onStateChange = (state: HerdState) => {
      seen.push(state);
    };
    const props = { floor, motion: true, inView: false, onStateChange };

    await draw(props);
    store.getState().advance(0);
    expect(seen).toEqual(['away']);

    await draw({ ...props, inView: true });
    store.getState().advance(0.2);
    expect(seen).toEqual(['away', 'arriving']);

    store.getState().advance(0.4);
    expect(seen).toEqual(['away', 'arriving']);

    store.getState().advance(ARRIVAL_SECONDS);
    expect(seen).toEqual(['away', 'arriving', 'lingering']);

    store.getState().advance(ARRIVAL_SECONDS + 0.5);
    expect(seen).toEqual(['away', 'arriving', 'lingering']);

    await draw({ ...props, inView: false });
    store.getState().advance(ARRIVAL_SECONDS + 1);
    expect(seen).toEqual(['away', 'arriving', 'lingering', 'paused']);

    await draw({ ...props, inView: true });
    store.getState().advance(ARRIVAL_SECONDS + 1.2);
    expect(seen).toEqual(['away', 'arriving', 'lingering', 'paused', 'lingering']);
  });

  it('reports still once when motion is not allowed', async () => {
    const seen: HerdState[] = [];
    await draw({
      floor,
      motion: false,
      inView: true,
      onStateChange: (state) => {
        seen.push(state);
      },
    });
    store.getState().advance(1);
    store.getState().advance(2);
    expect(seen).toEqual(['still']);
  });
});

describe('Visitor play', () => {
  const off = { pet: false, tapToWalk: false, feed: false, sound: false, coatPicker: false };

  function fakeHost() {
    return Object.assign(new EventTarget(), {
      getBoundingClientRect: () => ({ left: 0, top: 0, width: 1280, height: 800 }),
      style: { cursor: '', removeProperty: vi.fn() },
    }) as unknown as HTMLElement;
  }

  /** Clicks the screen position of a point on the bedding, seen from above and in front. */
  function click(host: HTMLElement, x: number, y: number, z: number) {
    const camera = store.getState().camera;
    camera.position.set(0, 8, 10);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();
    const at = new Vector3(x, y, z).project(camera);
    host.dispatchEvent(Object.assign(new Event('click'), {
      clientX: (at.x + 1) * 640,
      clientY: (1 - at.y) * 400,
    }));
  }

  async function playing(features: typeof off) {
    const host = fakeHost();
    const wake = vi.fn();
    await act(async () => {
      store = root.render(
        <CageFloorHerd
          floor={floor} motion inView onStateChange={() => {}}
          host={host} wake={wake} features={features}
        />,
      );
    });
    let seconds = 0;
    const advance = async (by: number) => {
      for (const end = seconds + by; seconds < end;) {
        seconds += 1 / 30;
        await act(async () => store.getState().advance(seconds));
      }
      store.getState().scene.updateMatrixWorld(true);
    };
    await advance(ARRIVAL_SECONDS + 0.5);
    const walkers = () => {
      const found: Object3D[] = [];
      store.getState().scene.traverse((object) => { if (object.name === 'walker') found.push(object); });
      return found;
    };
    return { host, wake, advance, walkers };
  }

  it('ignores clicks while every feature is off', async () => {
    const { host, wake } = await playing(off);
    expect(host.style.cursor).toBe('');
    wake.mockClear();
    click(host, -1, 0, 0);
    expect(wake).not.toHaveBeenCalled();
  });

  it('hops the Piggie that was clicked', async () => {
    const { host, wake, advance, walkers } = await playing({ ...off, pet: true });
    const [left, right] = walkers();
    click(host, left.position.x, 0.5 * left.scale.y, left.position.z);
    expect(wake).toHaveBeenCalled();
    await advance(0.3);
    expect(left.children[0].position.y).toBeGreaterThan(0);
    expect(right.children[0].position.y).toBe(0);
  });

  it('sends the Piggie on that side to a clicked spot', async () => {
    const { host, advance, walkers } = await playing({ ...off, tapToWalk: true });
    const [left, right] = walkers();
    const before = [left.position.clone(), right.position.clone()];
    click(host, -0.5, 0, 0);
    await advance(1);
    expect(left.position.x).toBeGreaterThan(before[0].x + 0.3);
    expect(right.position.distanceTo(before[1])).toBeLessThan(0.3);
  });
});

