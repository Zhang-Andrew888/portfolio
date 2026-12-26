import { describe, expect, it } from 'vitest';
import { createHerdClock } from './clock';
import { planHerd } from './behavior';

describe('createHerdClock', () => {
  it('advances only while Wheek at Me is in view', () => {
    const clock = createHerdClock();
    expect(clock.at(10, false)).toBe(0);
    expect(clock.at(20, true)).toBe(0);
    expect(clock.at(20.5, true)).toBe(0.5);
    expect(clock.at(21, true)).toBe(1);
  });

  it('holds the paused time while out of view and continues from that pause on return', () => {
    const clock = createHerdClock();
    clock.at(0, true);
    expect(clock.at(0.75, false)).toBe(0.75);
    expect(clock.at(40, false)).toBe(0.75);
    expect(clock.at(50, true)).toBe(0.75);
    expect(clock.at(50.25, true)).toBe(1);
  });

  it('resumes the same Piggie positions after leaving during arrival or lingering', () => {
    for (const pauseAt of [0.5, 30]) {
      const clock = createHerdClock();
      const plan = planHerd(42, { width: 12, depth: 2.5 });
      clock.at(0, true);
      const paused = plan.at(clock.at(pauseAt, false));
      expect(plan.at(clock.at(600, true))).toEqual(paused);
      expect(plan.at(clock.at(600.25, true))).toEqual(plan.at(pauseAt + 0.25));
    }
  });

  it('starts each visit at zero and ignores a repeated timestamp', () => {
    const first = createHerdClock();
    expect(first.at(4, true)).toBe(0);
    expect(first.at(4, true)).toBe(0);
    expect(first.at(5, true)).toBe(1);
    expect(createHerdClock().at(5, true)).toBe(0);
  });
});
