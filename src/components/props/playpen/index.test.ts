import { describe, expect, it } from 'vitest';
import { PROP_FOV, SLOT_ASPECTS, fitsSlot } from '../../stage/framing';
import Placeholder from '../Placeholder';
import { CAGE_PROPS } from '../registry';
import { PLAYPEN_SEED, poseFor } from './TunnelAndBall';
import interests from './index';
import { NEUTRAL, pose } from './motion';

describe('Playpen Cage Prop registration', () => {
  it('is registered for the interests Section and is not the placeholder', () => {
    expect(CAGE_PROPS.interests).toBe(interests);
    expect(interests.id).toBe('interests');
    expect(CAGE_PROPS.interests.Component).not.toBe(Placeholder);
  });

  it.each(Object.entries(SLOT_ASPECTS))('framing shows the whole unit box in the %s slot', (_slot, aspect) => {
    expect(fitsSlot(interests.framing, aspect, PROP_FOV)).toBe(true);
  });
});

describe('Playpen Cage Prop pose choice', () => {
  it('shows NEUTRAL when motion is false, whether or not it is shown', () => {
    expect(poseFor(false, true, 1.3)).toBe(NEUTRAL);
    expect(poseFor(false, false, 1.3)).toBe(NEUTRAL);
  });

  it('shows NEUTRAL while the slot is not shown', () => {
    expect(poseFor(true, false, 1.3)).toBe(NEUTRAL);
  });

  it('rolls the ball when motion is on and the slot is shown', () => {
    expect(poseFor(true, true, 1.3)).toEqual(pose(1.3, PLAYPEN_SEED));
  });
});
