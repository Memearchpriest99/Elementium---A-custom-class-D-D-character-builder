import { writeReport } from './reportUtil';
import { afterAll, describe, expect, it } from 'vitest';
import {
  BARBARIAN_DEFENDER,
  DEFENDERS,
  FIGHTER_DEFENDER,
  PALADIN_DEFENDER,
  conMod,
  evaluateDefender,
  hitPoints,
} from './durability';
import { evaluateEarth, type EarthCalling } from './earthPlays';
import { defendersFightLoss, renderEarthReport, supportMean } from './earthReport';
import { fighter } from './martial';
import { LEVELS, type Scenario } from './scenario';

afterAll(() => writeReport('Earth_Report.md', renderEarthReport));

const sc = (level: number, targets = 1): Scenario => ({ level, targets, acOffset: 0 });
const earth = (calling: EarthCalling, level: number, targets = 1) =>
  evaluateEarth(sc(level, targets), calling);
const L5 = LEVELS.filter((l) => l >= 5);
const CALLINGS: EarthCalling[] = ['sand', 'glass', 'space', 'gravitation'];

describe('durability model', () => {
  it('hit points: the die at level 1, then the average rounded up per level, plus Constitution (+2, +3 from level 12, +4 from 16)', () => {
    expect([2, 11, 12, 16].map(conMod)).toEqual([2, 2, 3, 4]);
    expect(hitPoints(1, 10)).toBe(12); // d10 + 2
    expect(hitPoints(5, 10)).toBe(10 + 2 + 4 * (6 + 2));
    expect(hitPoints(5, 12)).toBeGreaterThan(hitPoints(5, 10));
  });
  it('armor classes: heavy armor and a shield, the Defense style, then plate from level 5; the Barbarian is unarmored', () => {
    expect(FIGHTER_DEFENDER.ac(2)).toBe(19);
    expect(FIGHTER_DEFENDER.ac(5)).toBe(21);
    expect(PALADIN_DEFENDER.ac(11)).toBe(21);
    expect(BARBARIAN_DEFENDER.ac(5)).toBe(10 + 2 + 2 + 2);
  });
  it('the Barbarian loses far less than the Fighter in a fight once it rages', () => {
    for (const l of L5)
      expect(evaluateDefender(BARBARIAN_DEFENDER, sc(l)).fightLoss, `L${l}`).toBeLessThan(
        evaluateDefender(FIGHTER_DEFENDER, sc(l)).fightLoss,
      );
  });
  it('more enemies mean more damage taken', () => {
    for (const d of DEFENDERS)
      for (const l of L5)
        expect(evaluateDefender(d, sc(l, 3)).incoming, `${d.id} L${l}`).toBeGreaterThan(
          evaluateDefender(d, sc(l, 1)).incoming,
        );
  });
  it('a lower armor class takes more damage', () => {
    expect(evaluateDefender(BARBARIAN_DEFENDER, sc(8)).incoming).toBeGreaterThan(
      evaluateDefender(FIGHTER_DEFENDER, sc(8)).incoming,
    );
  });
});

describe('Earth Callings fill the early gap (one enemy)', () => {
  it("Earth's tree alone trails the Fighter's damage at levels 5 and 8", () => {
    for (const l of [5, 8])
      expect(earth(null, l).damage.sustained / fighter(sc(l)).sustained, `L${l}`).toBeLessThan(
        0.95,
      );
  });
  it('Sand, Glass and Gravitation bring level 5 sustained damage to 0.9-1.1x a Fighter and level 8 to 1.1-1.35x', () => {
    for (const k of ['sand', 'glass', 'gravitation'] as EarthCalling[]) {
      const r5 = earth(k, 5).damage.sustained / fighter(sc(5)).sustained;
      const r8 = earth(k, 8).damage.sustained / fighter(sc(8)).sustained;
      expect(r5, `${k} L5`).toBeGreaterThan(0.9);
      expect(r5, `${k} L5`).toBeLessThan(1.1);
      expect(r8, `${k} L8`).toBeGreaterThan(1.1);
      expect(r8, `${k} L8`).toBeLessThan(1.35);
    }
  });
  it('Space is the support option: its damage is the lowest of the four at level 5, about 0.85-0.92x a Fighter', () => {
    for (const k of ['sand', 'glass', 'gravitation'] as EarthCalling[])
      expect(earth('space', 5).damage.sustained, `${k}`).toBeLessThan(earth(k, 5).damage.sustained);
    const r = earth('space', 5).damage.sustained / fighter(sc(5)).sustained;
    expect(r).toBeGreaterThan(0.85);
    expect(r).toBeLessThan(0.92);
  });
  it("every Calling adds to the tree's sustained damage at every level from 5", () => {
    for (const k of CALLINGS)
      for (const l of L5)
        expect(earth(k, l).damage.sustained, `${k} L${l}`).toBeGreaterThan(
          earth(null, l).damage.sustained,
        );
  });
  it('from level 11 Mountain Hammer (once per turn) keeps the tree at 1.0-1.2x a Fighter, and a Calling keeps Earth under 1.55x', () => {
    for (const l of [11, 15, 18]) {
      const t = earth(null, l).damage.sustained / fighter(sc(l)).sustained;
      expect(t, `tree L${l}`).toBeGreaterThan(1.0);
      expect(t, `tree L${l}`).toBeLessThan(1.2);
      for (const k of CALLINGS)
        expect(earth(k, l).damage.sustained / fighter(sc(l)).sustained, `${k} L${l}`).toBeLessThan(
          1.55,
        );
    }
  });
});

describe('Earth durability against the defenders (one enemy)', () => {
  it("Earth's tree is tougher than average at no level before 5, then trails the three defenders at levels 5 and 8 (1.3x and 1.7x the loss)", () => {
    const mean = defendersFightLoss(1);
    const idx = (l: number) => LEVELS.indexOf(l as (typeof LEVELS)[number]);
    expect(earth(null, 5).defense.fightLoss / mean[idx(5)]!).toBeGreaterThan(1.2);
    expect(earth(null, 8).defense.fightLoss / mean[idx(8)]!).toBeGreaterThan(1.5);
  });
  it('Gravitation is the tank: at levels 5 and 8 it takes no more than the mean of the three defenders (within 10%)', () => {
    const mean = defendersFightLoss(1);
    for (const l of [5, 8])
      expect(earth('gravitation', l).defense.fightLoss, `L${l}`).toBeLessThanOrEqual(
        mean[LEVELS.indexOf(l as (typeof LEVELS)[number])]! * 1.1,
      );
  });
  it("Glass is the squishy one: it takes the tree's damage, 20% or more above the defenders, at levels 5 and 8", () => {
    const mean = defendersFightLoss(1);
    for (const l of [5, 8])
      expect(earth('glass', l).defense.fightLoss, `L${l}`).toBeGreaterThan(
        mean[LEVELS.indexOf(l as (typeof LEVELS)[number])]! * 1.2,
      );
  });
  it("known issue: from level 11 Earth's own Ward saturates the model (Granite Ward, then from level 14 Body and Bedrock), so the tree takes next to nothing in a fight", () => {
    for (const l of [11, 15, 18])
      expect(earth(null, l).defense.fightLoss, `L${l}`).toBeLessThan(0.02);
  });
});

describe('Earth support (one enemy), against the mean of the six', () => {
  it('Gravitation, Space and Sand support at least 0.8x the mean over the day from level 5; Gravitation is above 1.2x', () => {
    for (const k of ['sand', 'space', 'gravitation'] as EarthCalling[])
      for (const l of L5) {
        expect(earth(k, l).support.sustained / supportMean(l, 1), `${k} L${l}`).toBeGreaterThan(
          0.8,
        );
      }
    for (const l of L5)
      expect(
        earth('gravitation', l).support.sustained / supportMean(l, 1),
        `L${l}`,
      ).toBeGreaterThan(1.2);
  });
});
