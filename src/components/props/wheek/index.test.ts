import { describe, expect, it } from 'vitest';
import { PROP_FOV, SLOT_ASPECTS, fitsSlot } from '../../stage/framing';
import Placeholder from '../Placeholder';
import { CAGE_PROPS } from '../registry';
import { WHEEK_SEED, poseFor } from './Mailbox';
import contact from './index';
import { NEUTRAL, pose } from './motion';

function firstWiggleSeconds(): number {
  for (let index = 0; index <= 20 * 60; index++) {
    const seconds = index / 60;
    if (pose(seconds, WHEEK_SEED).flag !== NEUTRAL.flag) return seconds;
  }
  throw new Error('expected a flag wiggle within 20 seconds');
}

describe('Wheek at Me Cage Prop registration', () => {
  it('is registered for the contact Section and is not the placeholder', () => {
    expect(CAGE_PROPS.contact).toBe(contact);
    expect(contact.id).toBe('contact');
    expect(CAGE_PROPS.contact.Component).not.toBe(Placeholder);
  });

  it.each(Object.entries(SLOT_ASPECTS))('framing shows the whole unit box in the %s slot', (_slot, aspect) => {
    expect(fitsSlot(contact.framing, aspect, PROP_FOV)).toBe(true);
  });
});

describe('Wheek at Me Cage Prop pose choice', () => {
  it('shows NEUTRAL when motion is false, whether or not it is shown', () => {
    expect(poseFor(false, true, 1.3)).toBe(NEUTRAL);
    expect(poseFor(false, false, 1.3)).toBe(NEUTRAL);
  });

  it('shows NEUTRAL while the slot is not shown', () => {
    expect(poseFor(true, false, 1.3)).toBe(NEUTRAL);
  });

  it('wiggles the flag when motion is on and the slot is shown', () => {
    const seconds = firstWiggleSeconds();
    expect(poseFor(true, true, seconds)).toEqual(pose(seconds, WHEEK_SEED));
    expect(poseFor(true, true, seconds)).not.toEqual(NEUTRAL);
  });
});
