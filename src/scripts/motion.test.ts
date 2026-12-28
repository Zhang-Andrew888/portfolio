import { afterEach, describe, expect, it, vi } from 'vitest';
import { REDUCED_MOTION_QUERY, shouldRunMotion } from './motion';

afterEach(() => vi.unstubAllGlobals());

describe('shouldRunMotion', () => {
  it.each([true, false])('is the opposite of the reduced motion setting (%s)', (reduced) => {
    vi.stubGlobal('window', { matchMedia: (query: string) => ({ matches: query === REDUCED_MOTION_QUERY && reduced }) });
    expect(shouldRunMotion()).toBe(!reduced);
  });
});
