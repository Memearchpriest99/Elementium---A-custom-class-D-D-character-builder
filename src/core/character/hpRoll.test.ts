import { describe, expect, it } from 'vitest';
import { HP_FLOOR, rollHpRolls } from './hpRoll';

/** An rng that makes the d8 land on `face` (1-8). */
const face = (f: number) => () => (f - 1) / 8;

describe('rollHpRolls', () => {
  it('keeps 5 when the d8 rolls 5 or lower', () => {
    for (const f of [1, 2, 3, 4, 5]) expect(rollHpRolls(1, face(f))).toEqual([HP_FLOOR]);
  });
  it('replaces the 5 with a higher d8', () => {
    expect([6, 7, 8].map((f) => rollHpRolls(1, face(f))[0])).toEqual([6, 7, 8]);
  });
  it('rolls once per level and always lands in 5..8', () => {
    const r = rollHpRolls(19);
    expect(r).toHaveLength(19);
    expect(r.every((v) => v >= 5 && v <= 8)).toBe(true);
  });
  it('returns nothing for level 1', () => {
    expect(rollHpRolls(0)).toEqual([]);
  });
});
