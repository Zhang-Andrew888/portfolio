import { MathUtils } from 'three';
import { LENGTH } from './journey';

/** How far along the ending is. Everything is 0 until the visitor leaves the post office. */
export interface Farewell {
  /** From daylight to golden hour. */
  golden: number;
  /** The thank you written in clouds. */
  letters: number;
}

export function farewellAt(progress: number): Farewell {
  const screens = progress * LENGTH;
  return {
    golden: MathUtils.smoothstep(screens, LENGTH - 3.9, LENGTH - 1.6),
    letters: MathUtils.smoothstep(screens, LENGTH - 1.6, LENGTH - 0.5),
  };
}
