export interface StageGateInput {
  /** `detectWebGL` found a context. */
  webgl: boolean;
  /** Plain Mode is on. */
  plain: boolean;
}

/**
 * What the island does with the 3D canvas:
 * - `canvas`: load and mount it.
 * - `plain`: keep it unmounted for now. It mounts when Plain Mode ends.
 * - `unsupported`: never mount it this visit.
 */
export type StageGate = 'canvas' | 'plain' | 'unsupported';

export function gateStage({ webgl, plain }: StageGateInput): StageGate {
  if (!webgl) return 'unsupported';
  return plain ? 'plain' : 'canvas';
}
