import { describe, expect, it } from 'vitest';
import { dockFits } from './layout';

describe('dockFits (profile dock opens by default only where it does not shrink the tree)', () => {
  it('opens on wide stages: 1920x1080 with a 640 px sidebar', () => {
    expect(dockFits(1274, 1080, 20)).toBe(true);
  });
  it('stays closed on a 1440x900 laptop stage', () => {
    expect(dockFits(927, 900, 15.84)).toBe(false);
  });
  it('stays closed on the 1000x650 minimum window', () => {
    expect(dockFits(640, 650, 13)).toBe(false);
  });
  it('opens on an ultrawide 3440x1440 stage', () => {
    expect(dockFits(2740, 1440, 22)).toBe(true);
  });
});
