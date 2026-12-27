import type { HerdState } from '../stage/contracts';
import { ARRIVAL_SECONDS, type HerdPlan, type PiggieBehavior } from './behavior';

/** Fixed seed so the Cage Floor Herd always starts from the same plan. */
export const HERD_SEED = 1;

export interface MappedHerdFrame {
  scale: number;
  piggies: readonly [PiggieBehavior, PiggieBehavior];
  animate: boolean;
  /** `still` when motion is not allowed; otherwise the visit state is reported separately. */
  state: Extract<HerdState, 'still'> | null;
}

/**
 * Maps one Herd frame from the plan and the visible herd clock.
 * With motion off, both Piggies stand awake at their resting spots and the state is `still`.
 */
export function herdFrame(plan: HerdPlan, clock: number, motion: boolean): MappedHerdFrame {
  if (!motion) {
    const resting = plan.at(ARRIVAL_SECONDS);
    return {
      scale: plan.scale,
      piggies: [
        { ...resting[0], activity: 'idle' },
        { ...resting[1], activity: 'idle' },
      ],
      animate: false,
      state: 'still',
    };
  }

  const piggies = plan.at(clock);
  return {
    scale: plan.scale,
    piggies,
    animate: true,
    state: null,
  };
}
