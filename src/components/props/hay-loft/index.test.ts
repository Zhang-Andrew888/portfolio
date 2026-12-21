import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ReactElement } from 'react';
import { Group } from 'three';
import type { RootState } from '@react-three/fiber';
import { PROP_FOV, SLOT_ASPECTS, fitsSlot } from '../../stage/framing';
import { CAGE_PROPS } from '../registry';
import HayRack from './HayRack';
import definition from './index';
import { STRAND_COUNT } from './model';
import { NEUTRAL, pose } from './motion';

const harness = vi.hoisted(() => ({
  frame: undefined as ((state: RootState) => void) | undefined,
  object: undefined as unknown,
}));
vi.mock('@react-three/fiber', () => ({ useFrame: (frame: (state: RootState) => void) => { harness.frame = frame; } }));
vi.mock('react', () => ({ useMemo: (create: () => unknown) => (harness.object ??= create()) }));

function render(motion: boolean, shown: boolean): Group {
  const element = HayRack({ motion, shown }) as ReactElement<{ object: Group }>;
  expect(element.type).toBe('primitive');
  return element.props.object;
}

function advance(seconds: number) {
  harness.frame!({ clock: { getElapsedTime: () => seconds } } as RootState);
}

function sway(group: Group) {
  return Array.from({ length: STRAND_COUNT }, (_, index) => group.getObjectByName(`strand-${index}`)!.rotation.z);
}

beforeEach(() => { harness.object = undefined; harness.frame = undefined; });

describe('The Hay Loft registration', () => {
  it('registers the hay rack for Projects', () => {
    expect(CAGE_PROPS.projects).toBe(definition);
    expect(definition.id).toBe('projects');
    expect(definition.Component).toBe(HayRack);
  });

  it.each(Object.entries(SLOT_ASPECTS))('frames the whole Cage Prop in the %s Prop Slot', (_, aspect) => {
    expect(fitsSlot(definition.framing, aspect, PROP_FOV)).toBe(true);
  });

  it('keeps the same hay rack while its strands sway when shown', () => {
    const group = render(true, true);
    expect(group.getObjectByName('rack')).toBeDefined();
    expect(group.getObjectByName('ladder')).toBeDefined();
    advance(0.75);
    expect(sway(group)).toEqual(pose(0.75, 0).sway);
    expect(sway(group)).not.toEqual(NEUTRAL.sway);
    expect(render(true, true)).toBe(group);
    advance(1.5);
    expect(sway(group)).toEqual(pose(1.5, 0).sway);
  });

  it.each([[false, true], [true, false], [false, false]])('returns to neutral with motion=%s and shown=%s', (motion, shown) => {
    const group = render(true, true);
    advance(0.75);
    render(motion, shown);
    advance(1.5);
    expect(sway(group)).toEqual(NEUTRAL.sway);
    advance(2);
    expect(sway(group)).toEqual(NEUTRAL.sway);
  });
});
