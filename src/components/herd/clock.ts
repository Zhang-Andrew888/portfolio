/** Counts Herd seconds only while Wheek at Me is in view, so a return continues from the pause. */
export function createHerdClock() {
  let previous: number | null = null;
  let wasInView = false;
  let seconds = 0;

  return {
    at(now: number, inView: boolean): number {
      if (previous !== null && wasInView) seconds += Math.max(0, now - previous);
      previous = now;
      wasInView = inView;
      return seconds;
    },
  };
}
