import { describe, expect, it } from 'vitest';
import { RADAR_MAX, clampRatio, radarBandPath, radarPath, radarPoint, radarStatus } from './radar';

describe('radar geometry', () => {
  it('puts axis 0 straight up and goes clockwise', () => {
    const p0 = radarPoint(0, 6, RADAR_MAX, 100);
    expect(p0.x).toBeCloseTo(0);
    expect(p0.y).toBeCloseTo(-100);
    const p1 = radarPoint(1, 6, RADAR_MAX, 100);
    expect(p1.x).toBeGreaterThan(0);
    expect(p1.y).toBeLessThan(0);
  });
  it('clamps ratios and classifies bands', () => {
    expect(clampRatio(9)).toBe(RADAR_MAX);
    expect(clampRatio(-1)).toBe(0);
    expect(clampRatio(NaN)).toBe(0);
    expect(radarStatus(0.79)).toBe('low');
    expect(radarStatus(0.8)).toBe('ok');
    expect(radarStatus(1.2)).toBe('ok');
    expect(radarStatus(1.21)).toBe('high');
  });
  it('builds closed paths', () => {
    expect(radarPath([1, 1, 1], 100).endsWith('Z')).toBe(true);
    expect((radarBandPath(6, 100).match(/Z/g) ?? []).length).toBe(2);
  });
});
