import { describe, it, expect } from 'vitest';
import {
  classifyStageFailure,
  createStageLifecycle,
  watchContextLoss,
  type StageStatus,
} from './lifecycle';

function observe() {
  const seen: StageStatus[] = [];
  const lifecycle = createStageLifecycle((status) => seen.push(status));
  return { lifecycle, seen };
}

describe('the stage lifecycle', () => {
  it('starts loading, without announcing a change', () => {
    const { lifecycle, seen } = observe();
    expect(lifecycle.status()).toEqual({ kind: 'loading' });
    expect(seen).toEqual([]);
  });

  it('becomes ready once the scene reports it initialized', () => {
    const { lifecycle, seen } = observe();
    lifecycle.ready();
    expect(lifecycle.status()).toEqual({ kind: 'ready' });
    expect(seen).toEqual([{ kind: 'ready' }]);
  });

  it('falls back with the reason it was given, straight from loading', () => {
    const { lifecycle } = observe();
    lifecycle.fail('unsupported');
    expect(lifecycle.status()).toEqual({ kind: 'fallback', reason: 'unsupported' });
  });

  it('falls back with context-lost after it was ready', () => {
    const { lifecycle } = observe();
    lifecycle.ready();
    lifecycle.fail('context-lost');
    expect(lifecycle.status()).toEqual({ kind: 'fallback', reason: 'context-lost' });
  });

  it('never leaves fallback, so a late ready or a second failure changes nothing', () => {
    const { lifecycle, seen } = observe();
    lifecycle.fail('initialization-failed');
    lifecycle.ready();
    lifecycle.fail('context-lost');
    expect(lifecycle.status()).toEqual({ kind: 'fallback', reason: 'initialization-failed' });
    expect(seen).toHaveLength(1);
  });

  it('announces ready only once', () => {
    const { lifecycle, seen } = observe();
    lifecycle.ready();
    lifecycle.ready();
    expect(seen).toHaveLength(1);
  });

  it('ignores everything after teardown, such as the context loss teardown itself causes', () => {
    const { lifecycle, seen } = observe();
    lifecycle.ready();
    lifecycle.dispose();
    lifecycle.fail('context-lost');
    expect(lifecycle.status()).toEqual({ kind: 'ready' });
    expect(seen).toHaveLength(1);
  });
});

describe('classifying a renderer failure', () => {
  it('reports a renderer that cannot get a WebGL context as unsupported', () => {
    expect(classifyStageFailure(new Error('Error creating WebGL context.'))).toBe('unsupported');
  });

  it('reports a scene chunk that fails to load as initialization-failed', () => {
    const error = new TypeError('Failed to fetch dynamically imported module');
    expect(classifyStageFailure(error)).toBe('initialization-failed');
  });

  it('reports a render error, or a thrown non-error, as initialization-failed', () => {
    expect(classifyStageFailure(new Error('Cannot read properties of undefined'))).toBe(
      'initialization-failed',
    );
    expect(classifyStageFailure('boom')).toBe('initialization-failed');
    expect(classifyStageFailure(undefined)).toBe('initialization-failed');
  });
});

describe('watching a canvas for context loss', () => {
  it('reports a lost context', () => {
    const canvas = new EventTarget();
    let lost = 0;
    watchContextLoss(canvas, () => lost++);
    canvas.dispatchEvent(new Event('webglcontextlost'));
    expect(lost).toBe(1);
  });

  it('stops listening once released', () => {
    const canvas = new EventTarget();
    let lost = 0;
    const release = watchContextLoss(canvas, () => lost++);
    release();
    canvas.dispatchEvent(new Event('webglcontextlost'));
    expect(lost).toBe(0);
  });

  it('leads the stage to fallback and leaves it there without a retry', () => {
    const { lifecycle, seen } = observe();
    const canvas = new EventTarget();
    watchContextLoss(canvas, () => lifecycle.fail('context-lost'));
    lifecycle.ready();
    canvas.dispatchEvent(new Event('webglcontextlost'));
    canvas.dispatchEvent(new Event('webglcontextrestored'));
    lifecycle.ready();
    expect(lifecycle.status()).toEqual({ kind: 'fallback', reason: 'context-lost' });
    expect(seen).toEqual([{ kind: 'ready' }, { kind: 'fallback', reason: 'context-lost' }]);
  });
});
