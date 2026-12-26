import { act } from 'react';
import { createRoot, extend } from '@react-three/fiber';
import { Group, Mesh, MeshBasicMaterial, PlaneGeometry, type WebGLRenderer } from 'three';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { CagePropProps } from './contracts';
import FrameScheduler from './FrameScheduler';
import PropView from './PropView';

const { observed } = vi.hoisted(() => ({
  observed: new Map<string, CagePropProps & { idleFrames: number }>(),
}));

vi.mock('../props/registry', async () => {
  const { useFrame } = await import('@react-three/fiber');
  const definition = (id: string) => ({
    id,
    framing: { distance: 6, elevation: 0.35, lookAt: [0, 0.5, 0] },
    Component({ motion, shown }: CagePropProps) {
      useFrame(() => {
        observed.set(id, {
          motion,
          shown,
          idleFrames: (observed.get(id)?.idleFrames ?? 0) + Number(motion && shown),
        });
      });
      return null;
    },
  });
  return { CAGE_PROPS: { home: definition('home'), projects: definition('projects') } };
});

vi.mock('./Daylight', () => ({ default: () => null }));

extend({ Group, Mesh, MeshBasicMaterial, PlaneGeometry });

let root: ReturnType<typeof createRoot> | undefined;

beforeEach(() => {
  observed.clear();
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] });
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('window', Object.assign(new EventTarget(), {
    innerWidth: 1280,
    innerHeight: 800,
    setTimeout,
    clearTimeout,
  }));
  vi.stubGlobal('document', Object.assign(new EventTarget(), {
    hidden: false,
    createElement: () => ({ getContext: () => null }),
  }));
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) =>
    setTimeout(() => callback(performance.now()), 16),
  );
  vi.stubGlobal('cancelAnimationFrame', clearTimeout);
});

afterEach(async () => {
  await act(async () => root?.unmount());
  await vi.runOnlyPendingTimersAsync();
  root = undefined;
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

async function drawFrames(): Promise<void> {
  for (let frame = 0; frame < 5; frame++) {
    await act(async () => { await vi.advanceTimersByTimeAsync(16); });
  }
}

describe('Cage Prop idle motion', () => {
  it.each([375, 1280])('pauses an off-screen Prop Slot while another view animates at %ipx', async (width) => {
    window.innerWidth = width;
    let scrollY = 0;
    const element = (top: number, height: number) => ({
      dataset: {},
      getBoundingClientRect: () => ({
        x: 0, y: top - scrollY, left: 0, right: width, width, height,
        top: top - scrollY, bottom: top - scrollY + height,
      }),
    } as unknown as HTMLElement);
    const homeSection = element(0, 500);
    const homeSlot = element(100, 80);
    const projectsSection = element(500, 1000);
    const projectsSlot = element(600, 80);
    const canvas = element(0, 800) as HTMLCanvasElement;
    // Exercise real React, Fiber, drei Views and FrameScheduler, replacing only the GPU.
    // https://r3f.docs.pmnd.rs/api/canvas#custom-canvas
    const renderer = {
      domElement: canvas,
      render: vi.fn(),
      setPixelRatio: vi.fn(),
      setSize: vi.fn(),
      setViewport: vi.fn(),
      setScissor: vi.fn(),
      setScissorTest: vi.fn(),
      getClearColor: vi.fn(),
      getClearAlpha: () => 0,
      setClearColor: vi.fn(),
      clear: vi.fn(),
    } as unknown as WebGLRenderer;
    root = createRoot(canvas);
    await root.configure({
      gl: renderer, dpr: 1, frameloop: 'demand',
      size: { width, height: 800, top: 0, left: 0 },
    });
    await act(async () => {
      root!.render(
        <FrameScheduler motion>
          <PropView id="home" slot={homeSlot} section={homeSection} motion />
          <PropView id="projects" slot={projectsSlot} section={projectsSection} motion />
        </FrameScheduler>,
      );
    });
    await drawFrames();
    expect(observed.get('home')).toMatchObject({ shown: true, motion: true });
    expect(observed.get('projects')).toMatchObject({ shown: true, motion: true });
    expect(observed.get('home')!.idleFrames).toBeGreaterThan(0);

    // The home Prop Slot leaves the viewport, but its Section still exceeds the entry threshold.
    scrollY = 200;
    await act(async () => { window.dispatchEvent(new Event('scroll')); });
    await drawFrames();
    expect(homeSlot.getBoundingClientRect().bottom).toBeLessThan(0);
    expect(homeSection.getBoundingClientRect().bottom).toBeGreaterThan(window.innerHeight / 3);
    expect(['popping', 'shown']).toContain(homeSlot.dataset.propState);
    expect(observed.get('home')).toMatchObject({ shown: false, motion: true });
    const paused = observed.get('home')!.idleFrames;
    let animating = observed.get('projects')!.idleFrames;
    const draws = vi.mocked(renderer.render).mock.calls.length;
    await drawFrames();
    expect(observed.get('home')!.idleFrames).toBe(paused);
    expect(observed.get('projects')!.idleFrames).toBeGreaterThan(animating);
    expect(vi.mocked(renderer.render).mock.calls.length).toBeGreaterThan(draws);

    // Leaving the Section also keeps idle motion paused while the other view continues.
    scrollY = 600;
    await act(async () => { window.dispatchEvent(new Event('scroll')); });
    await drawFrames();
    expect(homeSection.getBoundingClientRect().bottom).toBeLessThan(0);
    expect(observed.get('home')!.shown).toBe(false);
    expect(observed.get('home')!.idleFrames).toBe(paused);
    animating = observed.get('projects')!.idleFrames;
    await drawFrames();
    expect(observed.get('projects')!.idleFrames).toBeGreaterThan(animating);

    scrollY = 0;
    await act(async () => { window.dispatchEvent(new Event('scroll')); });
    await drawFrames();
    expect(observed.get('home')!.shown).toBe(true);
    expect(observed.get('home')!.idleFrames).toBeGreaterThan(paused);
  });
});
