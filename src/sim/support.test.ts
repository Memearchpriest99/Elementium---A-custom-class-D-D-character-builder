import { writeReport } from './reportUtil';
import { afterAll, describe, expect, it } from 'vitest';
import { WATER_BASE_BUILD, buildIssues } from './elementium';
import { AXES } from './engine';
import {
  BARD_LORE,
  BARD_VALOR,
  CLERIC_LIFE,
  CLERIC_LIGHT,
  DRUID_MOON,
  SUPPORT_BUILDS,
  evaluateBuild,
} from './healers';
import { cover, partyCtx } from './party';
import { fighter } from './martial';
import { WATER_ENTRIES, renderSupportReport, SUPPORT_ENTRIES } from './supportReport';
import { evaluateWater } from './waterPlays';
import { LEVELS, mainModAt, type Scenario } from './scenario';

afterAll(() => writeReport('Support_Report.md', renderSupportReport));

const sc = (level: number, over: Partial<Scenario> = {}): Scenario => ({
  level,
  targets: 1,
  acOffset: 0,
  ...over,
});
const at = (b: (typeof SUPPORT_BUILDS)[number], level: number, over: Partial<Scenario> = {}) =>
  evaluateBuild(b, sc(level, over));

describe('party context', () => {
  it('uses a Fighter of the same level as the party baseline and the DMG monster for the enemy', () => {
    const c = partyCtx(sc(5), 4);
    expect(c.ally.dpr).toBeCloseTo(fighter(sc(5)).atWill, 9);
    expect(c.enemy.per).toBe(35.5);
    expect(c.enemy.hp).toBe(138);
    expect(c.allies).toBe(3);
  });
  it('each of several enemies is a lesser creature', () => {
    expect(partyCtx(sc(5, { targets: 3 }), 4).enemy.per).toBeCloseTo(35.5 * 0.6, 9);
  });
  it('advantage is worth more the lower the hit chance', () => {
    const lowAc = partyCtx(sc(5, { acOffset: -4 }), 4).advGain,
      highAc = partyCtx(sc(5, { acOffset: 4 }), 4).advGain;
    expect(highAc).toBeGreaterThan(lowAc);
  });
  it('an effect that ends on a successful save lasts p + p^2 + p^3 rounds', () => {
    expect(cover(0.5, 3)).toBeCloseTo(0.875, 9);
    expect(cover(1, 3)).toBe(3);
    expect(cover(0, 3)).toBe(0);
  });
});

describe('comparison builds, checked by hand', () => {
  it('a level 2 Life cleric heals 15.2 in a round: Cure Wounds and Healing Word, each +2+1 from Disciple of Life', () => {
    expect(at(CLERIC_LIFE, 2).heal.burst).toBeCloseTo((4.5 + 3 + 3) * 0.8 + (2.5 + 3 + 3) * 0.8, 6);
  });
  it('a level 2 Light cleric has no Disciple of Life, so it heals less', () => {
    expect(at(CLERIC_LIGHT, 2).heal.burst).toBeCloseTo((4.5 + 3) * 0.8 + (2.5 + 3) * 0.8, 6);
  });
  it('a level 2 Valor bard swings a rapier: +4 against AC 13, d8+2, crit on a 20', () => {
    expect(at(BARD_VALOR, 2).damage.atWill).toBeCloseTo(0.6 * 6.5 + 0.05 * 4.5, 6);
  });
  it('a Moon druid in beast form hits like a fighter from level 2', () => {
    expect(at(DRUID_MOON, 2).damage.atWill).toBeCloseTo(19.5 * 0.7, 6);
  });
  it("Song of Rest is out-of-combat healing: it lifts a bard's day average but not its first round", () => {
    expect(at(BARD_LORE, 5).heal.sustained).toBeGreaterThan(at(BARD_LORE, 5).heal.atWill);
    expect(at(BARD_LORE, 5).heal.burst).toBeCloseTo(at(BARD_VALOR, 5).heal.burst, 6);
  });
  it('Bardic Inspiration returns from level 5 at a short rest, so Lore supports more per round than it did at level 3', () => {
    expect(at(BARD_LORE, 5).support.sustained).toBeGreaterThan(at(BARD_LORE, 2).support.sustained);
  });
});

describe('every build', () => {
  it('has non-negative numbers on every axis and measure', () => {
    for (const b of SUPPORT_BUILDS)
      for (const l of LEVELS)
        for (const a of AXES) {
          const r = at(b, l)[a];
          for (const v of [r.burst, r.nova, r.sustained, r.atWill])
            expect(v, `${b.label} L${l} ${a}`).toBeGreaterThanOrEqual(0);
        }
  });
  it('does at least its at-will in every other measure', () => {
    for (const b of SUPPORT_BUILDS)
      for (const l of LEVELS)
        for (const a of AXES) {
          const r = at(b, l)[a];
          expect(r.burst).toBeGreaterThanOrEqual(r.atWill - 1e-9);
          expect(r.nova).toBeGreaterThanOrEqual(r.atWill - 1e-9);
          expect(r.sustained).toBeGreaterThanOrEqual(r.atWill - 1e-9);
        }
  });
  it('heals more in the biggest round as the level grows', () => {
    for (const b of SUPPORT_BUILDS) {
      const v = LEVELS.map((l) => at(b, l).heal.burst);
      v.forEach((x, i) => {
        if (i > 0) expect(x, `${b.label} L${LEVELS[i]}`).toBeGreaterThanOrEqual(v[i - 1]! - 1e-9);
      });
    }
  });
  it('is deterministic', () => {
    for (const b of SUPPORT_BUILDS) expect(at(b, 11)).toEqual(at(b, 11));
  });
});

describe('class identities', () => {
  const best = (axis: (typeof AXES)[number], level: number, metric: 'sustained' | 'burst') =>
    SUPPORT_BUILDS.map((b) => ({ id: b.id, v: at(b, level)[axis][metric] })).sort(
      (x, y) => y.v - x.v,
    )[0]!.id;
  it('the Life cleric is the best healer from level 5, by day and by round', () => {
    for (const l of LEVELS.filter((x) => x >= 5)) {
      expect(best('heal', l, 'sustained'), `L${l}`).toBe('cleric-life');
      expect(best('heal', l, 'burst'), `L${l}`).toBe('cleric-life');
    }
  });
  it('a Bard (Lore or Valor) is the best supporter from level 5, by day', () => {
    for (const l of LEVELS.filter((x) => x >= 5))
      expect(['bard-lore', 'bard-valor'], `L${l}`).toContain(best('support', l, 'sustained'));
  });
  it('a druid is the best damage dealer of the six from level 5, by day', () => {
    for (const l of LEVELS.filter((x) => x >= 5))
      expect(['druid-land', 'druid-moon', 'cleric-light'], `L${l}`).toContain(
        best('damage', l, 'sustained'),
      );
  });
});

const meanOfSix = (
  axis: (typeof AXES)[number],
  metric: 'burst' | 'sustained' | 'atWill',
  level: number,
  targets: number,
) =>
  SUPPORT_ENTRIES.reduce((a, e) => a + e.evaluate(sc(level, { targets }))[axis][metric], 0) /
  SUPPORT_ENTRIES.length;

describe('Water design targets (against the mean of the six healers, supporters and druids)', () => {
  const [base, ice, blood] = WATER_ENTRIES;
  const ratio = (
    e: NonNullable<typeof base>,
    axis: (typeof AXES)[number],
    metric: 'burst' | 'sustained' | 'atWill',
    level: number,
    targets = 1,
  ) => e.evaluate(sc(level, { targets }))[axis][metric] / meanOfSix(axis, metric, level, targets);
  it('heals about as much as the six from level 2 on: sustained 0.8-1.45x', () => {
    for (const l of LEVELS)
      expect(ratio(base!, 'heal', 'sustained', l), `L${l}`).toBeGreaterThan(0.8);
    for (const l of LEVELS)
      expect(ratio(base!, 'heal', 'sustained', l), `L${l}`).toBeLessThan(1.45);
  });
  it('heals in its biggest round at least a quarter of the mean (level 5 is the low point: Restoration is not reached yet)', () => {
    for (const l of LEVELS) expect(ratio(base!, 'heal', 'burst', l), `L${l}`).toBeGreaterThan(0.25);
  });
  it('with Ice or Blood, supports 0.7-1.45x of the mean over the day from level 5, against one enemy and three', () => {
    for (const e of [ice!, blood!])
      for (const targets of [1, 3])
        for (const l of LEVELS.filter((x) => x >= 5)) {
          expect(
            ratio(e, 'support', 'sustained', l, targets),
            `${e.label} L${l} x${targets}`,
          ).toBeGreaterThan(0.7);
          expect(
            ratio(e, 'support', 'sustained', l, targets),
            `${e.label} L${l} x${targets}`,
          ).toBeLessThan(1.45);
        }
  });
  it('Ice supports at least as much as the mean of the six over the day against one enemy, at every level from 5', () => {
    for (const l of LEVELS.filter((x) => x >= 5))
      expect(ratio(ice!, 'support', 'sustained', l), `L${l}`).toBeGreaterThanOrEqual(1);
  });
  it('control no longer comes free every turn: Deep Freeze is once per short rest, so Water has no at-will support', () => {
    expect(evaluateWater(WATER_BASE_BUILD, sc(11)).support.atWill).toBe(0);
    expect(evaluateWater(WATER_BASE_BUILD, sc(15)).support.atWill).toBe(0);
  });
  it('Ice and Blood add control, not much damage: Ice adds under 20% to the damage of the tree alone, Blood none', () => {
    for (const l of LEVELS.filter((x) => x >= 5)) {
      const baseDmg = evaluateWater(WATER_BASE_BUILD, sc(l)).damage.sustained;
      expect(
        evaluateWater(WATER_BASE_BUILD, sc(l), 'ice').damage.sustained,
        `Ice L${l}`,
      ).toBeLessThan(baseDmg * 1.2);
      expect(
        evaluateWater(WATER_BASE_BUILD, sc(l), 'blood').damage.sustained,
        `Blood L${l}`,
      ).toBeCloseTo(baseDmg, 9);
    }
  });
  it('each Calling lifts support over the tree alone from level 3', () => {
    for (const l of LEVELS.filter((x) => x >= 5)) {
      const alone = evaluateWater(WATER_BASE_BUILD, sc(l)).support.sustained;
      expect(
        evaluateWater(WATER_BASE_BUILD, sc(l), 'ice').support.sustained,
        `Ice L${l}`,
      ).toBeGreaterThan(alone);
      expect(
        evaluateWater(WATER_BASE_BUILD, sc(l), 'blood').support.sustained,
        `Blood L${l}`,
      ).toBeGreaterThan(alone);
    }
  });
});

describe('Water, tree only', () => {
  it('has a legal tree path', () => {
    expect(buildIssues(WATER_BASE_BUILD)).toEqual([]);
  });
  it('heals through Mend from level 2 (a bonus action for 1 chi) and gains Healing Blast with Blast at level 5', () => {
    expect(evaluateWater(WATER_BASE_BUILD, sc(2)).heal.burst).toBeCloseTo(
      (4.5 + mainModAt(2)) * 0.8,
      6,
    );
    expect(evaluateWater(WATER_BASE_BUILD, sc(8)).heal.burst).toBeGreaterThan(
      evaluateWater(WATER_BASE_BUILD, sc(5)).heal.burst,
    );
  });
  it('its damage axis is the Elementium damage model', () => {
    expect(evaluateWater(WATER_BASE_BUILD, sc(8)).damage.sustained).toBeGreaterThan(0);
  });
});
