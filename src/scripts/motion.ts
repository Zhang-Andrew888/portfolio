/** Plain Mode and the Visitor's reduced-motion setting, as read from the page. */
export interface MotionEnvironment {
  root: { dataset: DOMStringMap };
  matchMedia: (query: string) => { matches: boolean };
}

export const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

function pageEnvironment(): MotionEnvironment {
  return {
    root: document.documentElement,
    matchMedia: (query) => window.matchMedia(query),
  };
}

export function isPlainMode(env: MotionEnvironment = pageEnvironment()): boolean {
  return env.root.dataset.plain === 'true';
}

/** Whether the Herd (or any other motion) may run: off for Plain Mode or reduced motion. */
export function shouldRunMotion(env: MotionEnvironment = pageEnvironment()): boolean {
  return !isPlainMode(env) && !env.matchMedia(REDUCED_MOTION_QUERY).matches;
}
