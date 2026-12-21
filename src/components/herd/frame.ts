import type { HerdState } from '../stage/contracts';
import { ARRIVAL_SECONDS, type HerdPlan, type PiggieBehavior } from './behavior';
import { REST_POSE, type IdlePose } from './idle';

/** Fixed seed so the Cage Floor Herd always starts from the same plan. */
export const HERD_SEED = 1;

export interface MappedPiggie extends PiggieBehavior {
  /** `REST_POSE` when motion is not allowed; otherwise Piggie applies the activity pose. */
  pose: IdlePose | null;
}

export interface MappedHerdFrame {
  scale: number;
  piggies: readonly [MappedPiggie, MappedPiggie];
  animate: boolean;
  /** `still` when motion is not allowed; otherwise the visit state is reported separately. */
  state: Extract<HerdState, 'still'> | null;
}

function mapped(piggie: PiggieBehavior, pose: IdlePose | null): MappedPiggie {
  return { ...piggie, pose };
}

/**
 * Maps one Herd frame from the plan and the visible herd clock.
 * With motion off, both Piggies stand awake at their resting spots in `REST_POSE` and the state is `still`.
 */
export function herdFrame(plan: HerdPlan, clock: number, motion: boolean): MappedHerdFrame {
  if (!motion) {
    const resting = plan.at(ARRIVAL_SECONDS);
    return {
      scale: plan.scale,
      piggies: [
        mapped({ ...resting[0], activity: 'idle' }, REST_POSE),
        mapped({ ...resting[1], activity: 'idle' }, REST_POSE),
      ],
      animate: false,
      state: 'still',
    };
  }

  const piggies = plan.at(clock);
  return {
    scale: plan.scale,
    piggies: [mapped(piggies[0], null), mapped(piggies[1], null)],
    animate: true,
    state: null,
  };
}
