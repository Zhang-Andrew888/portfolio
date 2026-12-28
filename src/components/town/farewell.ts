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
    golden: MathUtils.smoothstep(screens, 17.6, 19.9),
    letters: MathUtils.smoothstep(screens, 19.9, 21),
  };
}
