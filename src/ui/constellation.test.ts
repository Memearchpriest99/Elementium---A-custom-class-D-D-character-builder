import { describe, expect, it } from 'vitest';
import {
  buildNeighbours,
  constellationEdges,
  stepFade,
  stringAlpha,
  STRING_ALPHA,
} from './constellation';

describe('string opacity', () => {
  it('is the normal strength elsewhere and far lower on the Chakra page', () => {
    expect(stringAlpha(1, false)).toBeCloseTo(STRING_ALPHA);
    expect(stringAlpha(1, true)).toBeLessThan(STRING_ALPHA * 0.25);
    expect(stringAlpha(1, true)).toBeGreaterThan(0);
  });
});

// a line of five stars: 0 - 1 - 2 - 3 - 4, ten units apart
const pts = [0, 10, 20, 30, 40].map((x) => ({ x, y: 0 }));

describe('constellation selection', () => {
  const nb = buildNeighbours(pts, 2);
  it('links each star to its nearest stars', () => {
    expect([...nb[2]!].sort()).toEqual([1, 3]);
    expect([...nb[0]!].sort()).toEqual([1, 2]);
  });
  it('strings the stars nearest the mouse to their direct neighbours only (1 hop)', () => {
    const edges = constellationEdges(pts, nb, { x: 0, y: 0 }, 1, 100);
    const keys = edges.map(([a, b]) => [a, b].sort().join('-')).sort();
    expect(keys).toEqual(['0-1', '0-2']); // never 1-3 or 3-4: those are two hops out
  });
  it('draws nothing when the mouse is far from every star', () => {
    expect(constellationEdges(pts, nb, { x: 500, y: 500 }, 2, 100)).toEqual([]);
  });
});

describe('stepFade', () => {
  it('rises slowly toward 1 and falls slowly toward 0', () => {
    const up = stepFade(0, true, 0.016);
    expect(up).toBeGreaterThan(0);
    expect(up).toBeLessThan(0.1);
    const down = stepFade(1, false, 0.016);
    expect(down).toBeLessThan(1);
    expect(down).toBeGreaterThan(0.9);
    expect(stepFade(0.99, true, 5)).toBe(1);
    expect(stepFade(0.01, false, 5)).toBe(0);
  });
});
