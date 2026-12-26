import { describe, expect, it } from 'vitest';
import { PROP_FOV, SLOT_ASPECTS, fitsSlot } from '../../stage/framing';
import Placeholder from '../Placeholder';
import { CAGE_PROPS } from '../registry';
import { HOME_SEED, poseFor } from './HideyHouse';
import home from './index';
import { NEUTRAL, pose } from './motion';

describe('Home Cage Prop registration', () => {
  it('is registered for the home Section and is not the placeholder', () => {
    expect(CAGE_PROPS.home).toBe(home);
    expect(home.id).toBe('home');
    expect(CAGE_PROPS.home.Component).not.toBe(Placeholder);
  });

  it.each(Object.entries(SLOT_ASPECTS))('framing shows the whole unit box in the %s slot', (_slot, aspect) => {
    expect(fitsSlot(home.framing, aspect, PROP_FOV)).toBe(true);
  });
});

describe('Home Cage Prop pose choice', () => {
  it('shows NEUTRAL when motion is false, whether or not it is shown', () => {
    expect(poseFor(false, true, 1.3)).toBe(NEUTRAL);
    expect(poseFor(false, false, 1.3)).toBe(NEUTRAL);
  });

  it('shows NEUTRAL while the slot is not shown', () => {
    expect(poseFor(true, false, 1.3)).toBe(NEUTRAL);
  });

  it('bobs when motion is on and the slot is shown', () => {
    expect(poseFor(true, true, 1.3)).toEqual(pose(1.3, HOME_SEED));
  });
});
