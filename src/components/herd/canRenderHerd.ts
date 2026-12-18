import { shouldRunMotion, type MotionEnvironment } from '../../scripts/motion';

/** What the Herd layer needs to know before it may draw: the page's motion settings and WebGL. */
export interface HerdEnvironment extends MotionEnvironment {
  webgl: boolean;
}

/** The slice of a canvas element that WebGL detection touches. */
export interface WebGLProbeCanvas {
  getContext: (contextId: string) => unknown;
}

interface LoseContextExtension {
  loseContext: () => void;
}

/** Whether a WebGL context can be created. Releases the probe context straight away. */
export function detectWebGL(createCanvas: () => WebGLProbeCanvas): boolean {
  try {
    const canvas = createCanvas();
    const context = canvas.getContext('webgl2') ?? canvas.getContext('webgl');
    if (!context) return false;
    const lose = (
      context as { getExtension?: (name: string) => LoseContextExtension | null }
    ).getExtension?.('WEBGL_lose_context');
    lose?.loseContext();
    return true;
  } catch {
    return false;
  }
}

/** The Herd draws only with WebGL, Plain Mode off and no reduced-motion request. */
export function canRenderHerd(env: HerdEnvironment): boolean {
  return env.webgl && shouldRunMotion(env);
}
