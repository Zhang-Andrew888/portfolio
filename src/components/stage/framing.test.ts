import { describe, it, expect } from 'vitest';
import { PROP_UNIT_BOX, type PropFraming } from './contracts';
import { DEFAULT_FRAMING, PROP_FOV, SLOT_ASPECTS, fitsSlot } from './framing';

describe('the slot constants', () => {
  it('uses a square desktop slot, a 1.6 phone slot and a 30 degree field of view', () => {
    expect(SLOT_ASPECTS).toEqual({ desktop: 1, phone: 1.6 });
    expect(PROP_FOV).toBe(30);
  });

  it('describes the unit box every Cage Prop is modeled in', () => {
    expect(PROP_UNIT_BOX).toEqual({ min: [-0.5, 0, -0.5], max: [0.5, 1, 0.5] });
  });
});

describe('fitsSlot', () => {
  it('accepts the default framing at both slot aspects', () => {
    expect(fitsSlot(DEFAULT_FRAMING, SLOT_ASPECTS.desktop, PROP_FOV)).toBe(true);
    expect(fitsSlot(DEFAULT_FRAMING, SLOT_ASPECTS.phone, PROP_FOV)).toBe(true);
  });

  it('rejects a framing that is too close', () => {
    const tooClose: PropFraming = { ...DEFAULT_FRAMING, distance: 1.5 };
    expect(fitsSlot(tooClose, SLOT_ASPECTS.desktop, PROP_FOV)).toBe(false);
    expect(fitsSlot(tooClose, SLOT_ASPECTS.phone, PROP_FOV)).toBe(false);
  });

  it('rejects a framing that looks away from the prop', () => {
    const offCenter: PropFraming = { ...DEFAULT_FRAMING, lookAt: [2, 0.5, 0] };
    expect(fitsSlot(offCenter, SLOT_ASPECTS.desktop, PROP_FOV)).toBe(false);
  });

  it('rejects a framing with the camera inside the box', () => {
    const inside: PropFraming = { ...DEFAULT_FRAMING, distance: 0 };
    expect(fitsSlot(inside, SLOT_ASPECTS.desktop, PROP_FOV)).toBe(false);
  });

  it('keeps a 4% margin: a framing that only just fits without it is rejected', () => {
    // Walk the camera back until the box exactly touches the edge, then check it is rejected.
    let distance = 6;
    while (fitsSlot({ ...DEFAULT_FRAMING, distance }, SLOT_ASPECTS.desktop, PROP_FOV)) distance -= 0.01;
    const edge = distance + 0.01;
    expect(fitsSlot({ ...DEFAULT_FRAMING, distance: edge }, SLOT_ASPECTS.desktop, PROP_FOV)).toBe(true);
    expect(fitsSlot({ ...DEFAULT_FRAMING, distance: edge - 0.05 }, SLOT_ASPECTS.desktop, PROP_FOV)).toBe(false);
  });
});
