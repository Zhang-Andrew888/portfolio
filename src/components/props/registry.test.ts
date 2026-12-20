import { describe, it, expect } from 'vitest';
import { SECTIONS } from '../../data/sections';
import { DEFAULT_FRAMING, PROP_FOV, SLOT_ASPECTS, fitsSlot } from '../stage/framing';
import { CAGE_PROPS } from './registry';
import Placeholder from './Placeholder';

describe('CAGE_PROPS', () => {
  it('has exactly one Cage Prop per Section, keyed by Section id', () => {
    expect(Object.keys(CAGE_PROPS).sort()).toEqual(['contact', 'home', 'interests', 'projects']);
    expect(Object.keys(CAGE_PROPS).sort()).toEqual(SECTIONS.map((section) => section.id).sort());
  });

  it.each(Object.entries(CAGE_PROPS))('%s carries its own Section id', (key, definition) => {
    expect(definition.id).toBe(key);
  });

  it.each(Object.entries(CAGE_PROPS))('%s starts on the placeholder with the default framing', (_key, definition) => {
    expect(definition.Component).toBe(Placeholder);
    expect(definition.framing).toBe(DEFAULT_FRAMING);
  });

  it.each(Object.entries(CAGE_PROPS))('%s framing shows the whole unit box in both slots', (_key, definition) => {
    for (const aspect of Object.values(SLOT_ASPECTS)) {
      expect(fitsSlot(definition.framing, aspect, PROP_FOV)).toBe(true);
    }
  });
});
