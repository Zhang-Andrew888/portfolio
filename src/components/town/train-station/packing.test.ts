import { describe, expect, it } from 'vitest';
import { pack, type Packing } from './packing';

const FRAME = 1 / 60;

/** Every frame of the next few seconds. */
function play(from: Packing, open: string | null) {
  const frames = [from];
  for (let i = 0; i < 240; i += 1) frames.push(pack(frames.at(-1)!, open, FRAME, true));
  return frames;
}

describe('pack', () => {
  it('opens for a role and shuts again', () => {
    const opened = play({ progress: 0, role: null }, 'a').at(-1)!;
    expect(opened).toEqual({ progress: 1, role: 'a' });
    expect(play(opened, null).at(-1)!.progress).toBe(0);
  });

  it('only changes what is inside while the lid is shut', () => {
    const frames = play({ progress: 1, role: 'a' }, 'b');
    const change = frames.findIndex(({ role }) => role === 'b');
    expect(frames[change].progress).toBe(0);
    expect(frames.at(-1)).toEqual({ progress: 1, role: 'b' });
  });

  it('follows the latest role when the visitor changes their mind', () => {
    const partway = play({ progress: 1, role: 'a' }, 'b')[10];
    expect(play(partway, 'c').at(-1)).toEqual({ progress: 1, role: 'c' });
    expect(play(partway, 'a').at(-1)).toEqual({ progress: 1, role: 'a' });
  });

  it('switches at once with reduced motion', () => {
    expect(pack({ progress: 1, role: 'a' }, 'b', FRAME, false)).toEqual({ progress: 1, role: 'b' });
    expect(pack({ progress: 1, role: 'a' }, null, FRAME, false).progress).toBe(0);
  });
});
