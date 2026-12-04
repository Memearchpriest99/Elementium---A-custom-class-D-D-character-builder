import { describe, expect, it } from 'vitest';
import type { Scores } from './axes';
import {
  axisVerdict,
  failReasons,
  levelVerdict,
  median,
  nearestClasses,
  type ClassRef,
} from './classVerdict';

const S = (
  damage: number,
  survivability: number,
  support: number,
  control: number,
  mobility: number,
  utility: number,
): Scores => ({
  damage,
  survivability,
  support,
  control,
  mobility,
  utility,
});

// Four classes with support means 0, 4, 10, 20 (median 7, class-weighted mean 8.5).
const support: ClassRef[] = [
  { name: 'Fighter', value: 0 },
  { name: 'Paladin', value: 4 },
  { name: 'Druid', value: 10 },
  { name: 'Wizard', value: 20 },
];

describe('class-comparison verdict helper', () => {
  it('judges a span axis from the lowest class mean up to 1.15 x the top class, rank 1 allowed', () => {
    expect(axisVerdict('support', 4, 8.5, support)).toMatchObject({
      rule: 'span',
      position: 'inside',
      floor: 0,
      ceiling: 23,
      pass: true,
    });
    expect(axisVerdict('support', 20, 8.5, support).pass).toBe(true);
    // above the top class (rank 1) but within 15% of it: passes
    expect(axisVerdict('support', 23, 8.5, support)).toMatchObject({
      position: 'above',
      rank: 1,
      pass: true,
    });
    expect(axisVerdict('support', 23.5, 8.5, support)).toMatchObject({
      fail: 'ceiling',
      pass: false,
    });
    expect(axisVerdict('support', -0.5, 8.5, support)).toMatchObject({
      position: 'below',
      fail: 'floor',
      pass: false,
    });
  });

  it('flags a score of exactly 0 as a soft warning, not a failure', () => {
    const v = axisVerdict('support', 0, 8.5, support);
    expect(v).toMatchObject({ zero: true, pass: true });
    expect(axisVerdict('support', 0.1, 8.5, support).zero).toBe(false);
  });

  it('reports rank (1 = highest class mean) and percentile among the classes', () => {
    const v = axisVerdict('support', 10, 8.5, support);
    expect(v.rank).toBe(2); // only Wizard (20) is strictly above 10
    expect(v.percentile).toBe(50); // Fighter and Paladin are strictly below
    expect(v.classes).toBe(4);
    expect(v.minClass).toBe('Fighter');
    expect(v.maxClass).toBe('Wizard');
    expect(axisVerdict('support', 25, 8.5, support).rank).toBe(1);
    expect(axisVerdict('support', -1, 8.5, support).rank).toBe(5);
  });

  it('judges damage and survivability by a 0.8 floor on the class-weighted mean and the 1.15 x top-class ceiling', () => {
    const band: ClassRef[] = [
      { name: 'A', value: 5 },
      { name: 'B', value: 15 },
    ];
    expect(axisVerdict('damage', 8, 10, band)).toMatchObject({
      rule: 'floor',
      ratio: 0.8,
      pass: true,
    });
    expect(axisVerdict('damage', 7.9, 10, band)).toMatchObject({ fail: 'floor', pass: false });
    // no 1.2 ceiling on the ratio any more: 1.5 x the mean passes while within 1.15 x the top class (17.25)
    expect(axisVerdict('survivability', 15, 10, band)).toMatchObject({ rank: 1, pass: true });
    expect(axisVerdict('survivability', 17.25, 10, band).pass).toBe(true);
    expect(axisVerdict('survivability', 17.3, 10, band)).toMatchObject({
      fail: 'ceiling',
      pass: false,
    });
    expect(axisVerdict('damage', 0, 0, band)).toMatchObject({ pass: true, zero: true }); // zero mean: no floor
  });

  it('finds the nearest class below and above a score', () => {
    const near = nearestClasses(7, support);
    expect(near.below?.name).toBe('Paladin');
    expect(near.above?.name).toBe('Druid');
    expect(nearestClasses(-1, support).below).toBeUndefined();
    expect(nearestClasses(25, support).above).toBeUndefined();
  });

  it('takes the median of the Calling builds', () => {
    expect(median([3, 1, 2])).toBe(2);
    expect(median([1, 2, 3, 4])).toBe(2.5);
    expect(median([])).toBe(0);
  });

  it('passes a level only when all six axes pass their rule, names the failing axis and lists zero axes', () => {
    const classes: Record<string, Scores> = {
      Fighter: S(10, 10, 0, 0, 1, 1),
      Paladin: S(12, 12, 4, 2, 2, 3),
      Druid: S(8, 8, 10, 6, 3, 5),
      Wizard: S(15, 15, 20, 9, 4, 8),
    };
    const mean = S(10, 10, 8.5, 4, 2.5, 4.25);
    const ok = levelVerdict(S(10, 10, 5, 3, 2, 4), classes, mean);
    expect(ok.pass).toBe(true);
    expect(ok.zeros).toEqual([]);
    expect(failReasons(ok)).toEqual([]);

    const top = levelVerdict(S(10, 10, 0, 10, 2, 4), classes, mean); // control 10: rank 1, within 1.15 x 9
    expect(top.pass).toBe(true);
    expect(top.axes.control.rank).toBe(1);
    expect(top.zeros).toEqual(['support']);

    const bad = levelVerdict(S(10, 10, 5, 12, 2, 4), classes, mean); // control 12 over 1.15 x Wizard 9
    expect(bad.pass).toBe(false);
    expect(failReasons(bad)).toEqual([
      'control 12.0 over the ceiling 10.3 (1.15 x top class Wizard 9.0)',
    ]);
  });
});
