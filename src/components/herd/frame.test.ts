import { describe, expect, it } from 'vitest';
import { ARRIVAL_SECONDS, planHerd } from './behavior';
import { herdFrame } from './frame';
import { REST_POSE } from './idle';

const floor = { width: 12, depth: 2.5 };

describe('herdFrame', () => {
  it('returns rest poses and the still state when motion is not allowed', () => {
    const plan = planHerd(1, floor);
    const resting = plan.at(ARRIVAL_SECONDS);
    const frame = herdFrame(plan, 40, false);

    expect(frame.state).toBe('still');
    expect(frame.animate).toBe(false);
    expect(frame.scale).toBe(plan.scale);
    for (const index of [0, 1] as const) {
      expect(frame.piggies[index].position).toEqual(resting[index].position);
      expect(frame.piggies[index].heading).toBe(resting[index].heading);
      expect(frame.piggies[index].activity).toBe('idle');
      expect(frame.piggies[index].pose).toEqual(REST_POSE);
    }
  });

  it('maps both Piggies from the plan at the herd clock when motion is allowed', () => {
    const plan = planHerd(1, floor);
    const frame = herdFrame(plan, 0.4, true);

    expect(frame.animate).toBe(true);
    expect(frame.state).toBeNull();
    expect(frame.piggies).toEqual(plan.at(0.4).map((piggie) => ({ ...piggie, pose: null })));
  });
});
