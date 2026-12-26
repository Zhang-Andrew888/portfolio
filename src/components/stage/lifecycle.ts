/** Why the 3D stage is unavailable. The portfolio's HTML works whatever the reason. */
export type FallbackReason = 'unsupported' | 'initialization-failed' | 'context-lost';

export type StageStatus =
  | { kind: 'loading' }
  | { kind: 'ready' }
  | { kind: 'fallback'; reason: FallbackReason };

export interface StageLifecycle {
  status(): StageStatus;
  /** The scene has initialized and can render. Only counts while still loading. */
  ready(): void;
  /** The stage cannot continue. Fallback is final for the visit: nothing retries. */
  fail(reason: FallbackReason): void;
  /** Teardown. Later reports are ignored, including the context loss teardown itself causes. */
  dispose(): void;
}

/** Tracks the stage's status and reports each change once. `loading` moves to `ready` or `fallback`; `ready` can only move to `fallback`. */
export function createStageLifecycle(onChange: (status: StageStatus) => void): StageLifecycle {
  let status: StageStatus = { kind: 'loading' };
  let disposed = false;

  const settle = (next: StageStatus) => {
    status = next;
    onChange(next);
  };

  return {
    status: () => status,
    ready() {
      if (!disposed && status.kind === 'loading') settle({ kind: 'ready' });
    },
    fail(reason) {
      if (!disposed && status.kind !== 'fallback') settle({ kind: 'fallback', reason });
    },
    dispose() {
      disposed = true;
    },
  };
}

/** Maps whatever the scene failed with to a reason code. Only the renderer being unable to get WebGL is `unsupported`; messages and stacks are never shown. */
export function classifyStageFailure(error: unknown): FallbackReason {
  const message = error instanceof Error ? error.message : '';
  return /error creating webgl context|webgl.*(not supported|unavailable)/i.test(message)
    ? 'unsupported'
    : 'initialization-failed';
}

/** Calls `onLost` when the canvas loses its WebGL context. Returns the function that stops listening. */
export function watchContextLoss(canvas: EventTarget, onLost: () => void): () => void {
  canvas.addEventListener('webglcontextlost', onLost);
  return () => canvas.removeEventListener('webglcontextlost', onLost);
}
