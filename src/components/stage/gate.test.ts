import { describe, it, expect } from 'vitest';
import { gateStage } from './gate';

describe('gating the 3D canvas', () => {
  it('mounts the canvas when WebGL works and Plain Mode is off', () => {
    expect(gateStage({ webgl: true, plain: false })).toBe('canvas');
  });

  it('holds the canvas back while Plain Mode is on, so it can mount when Plain Mode ends', () => {
    expect(gateStage({ webgl: true, plain: true })).toBe('plain');
  });

  it('never mounts the canvas without WebGL, with Plain Mode on or off', () => {
    expect(gateStage({ webgl: false, plain: false })).toBe('unsupported');
    expect(gateStage({ webgl: false, plain: true })).toBe('unsupported');
  });
});
