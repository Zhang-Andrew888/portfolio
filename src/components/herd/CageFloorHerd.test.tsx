import { act } from 'react';
import { createRoot, extend, type RootStore } from '@react-three/fiber';
import {
  Group, IcosahedronGeometry, Mesh, MeshStandardMaterial,
  PlaneGeometry, type WebGLRenderer,
} from 'three';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { HerdProps, HerdState } from '../stage/contracts';
import { ARRIVAL_SECONDS } from './behavior';
import Herd, { CageFloorHerd } from './index';

extend({ Group, Mesh, IcosahedronGeometry, MeshStandardMaterial, PlaneGeometry });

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
