import { writeReport } from './reportUtil';
import { afterAll, describe, expect, it } from 'vitest';
import { evaluateAir, type AirCalling } from './airPlays';
import { airDefendersLoss, damageYard, renderAirReport } from './airReport';
import { FIGHTER_DEFENDER, MONK_DEFENDER, evaluateDefender } from './durability';
import { supportMean } from './earthReport';
import { LEVELS, type Scenario } from './scenario';

afterAll(() => writeReport('Air_Report.md', renderAirReport));

const sc = (level: number, targets = 1): Scenario => ({ level, targets, acOffset: 0 });
const air = (calling: AirCalling, level: number, targets = 1) =>
  evaluateAir(sc(level, targets), calling);
const L5 = LEVELS.filter((l) => l >= 5);
const idx = (l: number) => LEVELS.indexOf(l as (typeof LEVELS)[number]);

describe('Monk defender', () => {
  it('is unarmored (10 + Dexterity + Wisdom 2) and has the d8 hit die', () => {
    expect(MONK_DEFENDER.ac(5)).toBe(16);
    expect(MONK_DEFENDER.hp(5)).toBeLessThan(FIGHTER_DEFENDER.hp(5));
  });
  it('Patient Defense and Deflect Missiles stop some damage, but the Monk is not tougher than the plated Fighter at level 8', () => {
    const m = evaluateDefender(MONK_DEFENDER, sc(8));
    expect(m.prevented.nova).toBeGreaterThan(0);
    expect(m.fightLoss).toBeGreaterThan(0.1);
  });
});

describe('Air Callings (one enemy, mean of a Monk and a Sorcerer)', () => {
  it("Air's tree alone sits near the yardstick at levels 5 and 8 (0.78-0.95x sustained)", () => {
    for (const l of [5, 8]) {
      const r = air(null, l).damage.sustained / damageYard('sustained', l, 1);
      expect(r, `L${l}`).toBeGreaterThan(0.78);
      expect(r, `L${l}`).toBeLessThan(0.95);
    }
  });
  it('Sound is the damage option: 1.05-1.15x at level 5, 1.05-1.2x at level 8, and under 1.65x at every level from 11', () => {
    const r = (l: number) => air('sound', l).damage.sustained / damageYard('sustained', l, 1);
    expect(r(5)).toBeGreaterThan(1.05);
    expect(r(5)).toBeLessThan(1.15);
    expect(r(8)).toBeGreaterThan(1.05);
    expect(r(8)).toBeLessThan(1.2);
    for (const l of [11, 15, 18]) expect(r(l), `L${l}`).toBeLessThan(1.65);
  });
  it("Sound adds to the tree's sustained damage at every level from 5; Trickery adds no damage of its own", () => {
    for (const l of L5) {
      expect(air('sound', l).damage.sustained, `L${l}`).toBeGreaterThan(
        air(null, l).damage.sustained,
      );
      expect(air('trickery', l).damage.sustained, `L${l}`).toBeCloseTo(
        air(null, l).damage.sustained,
        6,
      );
    }
  });
});

describe('Air durability and evasion (three enemies, against the mean of a Monk and a Fighter)', () => {
  it('Trickery takes less than the tree at levels 5-11, and no more than 1.0x the Monk-and-Fighter mean', () => {
    const mean = airDefendersLoss(3);
    for (const l of [5, 8, 11]) {
      expect(air('trickery', l, 3).defense.fightLoss, `L${l}`).toBeLessThan(
        air(null, l, 3).defense.fightLoss,
      );
      expect(air('trickery', l, 3).defense.fightLoss / mean[idx(l)]!, `L${l}`).toBeLessThan(1.0);
    }
  });
  it('Sound adds no defence: it takes what the tree takes', () => {
    for (const l of L5)
      expect(air('sound', l, 3).defense.fightLoss, `L${l}`).toBeCloseTo(
        air(null, l, 3).defense.fightLoss,
        6,
      );
  });
  it("known issue: from level 15 the tree's Ward, Elemental Body and Eye of the Storm still saturate the model against one enemy, even with Windshear Ward limited to once a combat", () => {
    for (const l of [15, 18]) expect(air(null, l).defense.fightLoss, `L${l}`).toBeLessThan(0.02);
  });
});

describe('Air support (one enemy), against the mean of the six', () => {
  it('Trickery supports at least 0.85x the mean from level 5; the tree alone and Sound stay under 0.8x', () => {
    for (const l of L5) {
      expect(air('trickery', l).support.sustained / supportMean(l, 1), `L${l}`).toBeGreaterThan(
        0.85,
      );
      expect(air('sound', l).support.sustained / supportMean(l, 1), `L${l}`).toBeLessThan(0.8);
    }
  });
});
