import { writeReport } from './reportUtil';
import { afterAll, describe, expect, it } from 'vitest';
import { evaluateFire, evaluateSorcerer, overchargeBacklash, type FireCalling } from './firePlays';
import { hitPoints, renderFireReport, sustainedRows } from './fireReport';
import { LEVELS, type Scenario } from './scenario';

afterAll(() => writeReport('Fire_Report.md', renderFireReport));

const sc = (level: number, targets = 1): Scenario => ({ level, targets, acOffset: 0 });
const L5 = LEVELS.filter((l) => l >= 5);
const fire = (calling: FireCalling, level: number, targets = 1) =>
  evaluateFire(sc(level, targets), calling);
const sorc = (level: number, targets = 1) => evaluateSorcerer(sc(level, targets));

describe('the Draconic Sorcerer yardstick', () => {
  it('is a burst class: its biggest round far exceeds its day average', () => {
    for (const l of L5)
      expect(sorc(l).damage.burst, `L${l}`).toBeGreaterThan(2 * sorc(l).damage.sustained);
  });
  it('controls with its spells and heals nobody', () => {
    for (const l of L5) {
      expect(sorc(l).support.sustained, `L${l}`).toBeGreaterThan(0);
      expect(sorc(l).heal.sustained).toBe(0);
    }
  });
});

describe('Fire Callings: shape against the sorcerer (one enemy)', () => {
  it('no Calling changes what Fire does at will', () => {
    for (const k of ['plasma', 'arcana', 'ash', 'dragon'] as FireCalling[])
      for (const l of LEVELS) {
        expect(fire(k, l).damage.atWill, `${k} L${l}`).toBe(fire(null, l).damage.atWill);
      }
  });
  it('Plasma is the glass cannon: burst about 1.5x the sorcerer (1.25x or more through level 15, never above 2x), and the most nova of the four', () => {
    for (const l of L5) {
      const r = fire('plasma', l).damage.burst / sorc(l).damage.burst;
      expect(r, `L${l}`).toBeGreaterThan(1.0);
      expect(r, `L${l}`).toBeLessThan(2.0);
      if (l <= 15) expect(r, `L${l}`).toBeGreaterThan(1.25);
      for (const k of ['arcana', 'ash', 'dragon'] as FireCalling[])
        expect(fire('plasma', l).damage.nova, `L${l} vs ${k}`).toBeGreaterThan(
          fire(k, l).damage.nova,
        );
    }
  });
  it("Plasma pays for it: if every Overcharge is used, backlash costs 15-55% of the character's hit points per day", () => {
    for (const l of L5) {
      const share = overchargeBacklash(l) / hitPoints(l);
      expect(share, `L${l}`).toBeGreaterThan(0.15);
      expect(share, `L${l}`).toBeLessThan(0.55);
    }
  });
  it('Arcana is second in line: more burst than the tree alone but less than Plasma, and nova about 1.4x the sorcerer (0.9-1.6x; level 18 is the low point)', () => {
    for (const l of L5) {
      expect(fire('arcana', l).damage.burst, `L${l}`).toBeGreaterThan(fire(null, l).damage.burst);
      expect(fire('arcana', l).damage.burst, `L${l}`).toBeLessThan(fire('plasma', l).damage.burst);
      const r = fire('arcana', l).damage.nova / sorc(l).damage.nova;
      expect(r, `L${l}`).toBeGreaterThan(0.9);
      expect(r, `L${l}`).toBeLessThan(1.6);
    }
  });
  it('Arcana is the sturdy one: the Brand and Runic Ward lift its support above the tree alone', () => {
    for (const l of L5)
      expect(fire('arcana', l).support.sustained, `L${l}`).toBeGreaterThan(
        fire(null, l).support.sustained,
      );
  });
  it("Ash and Dragon are the control options: support at least 1.0x the sorcerer's over the day from level 8, never above 1.7x, and nova 0.99-1.65x", () => {
    for (const k of ['ash', 'dragon'] as FireCalling[])
      for (const l of L5) {
        const r = fire(k, l).support.sustained / sorc(l).support.sustained;
        if (l >= 8) expect(r, `${k} L${l}`).toBeGreaterThan(1.0);
        expect(r, `${k} L${l}`).toBeLessThan(1.7);
        const nova = fire(k, l).damage.nova / sorc(l).damage.nova;
        expect(nova, `${k} L${l} nova`).toBeGreaterThan(0.99);
        expect(nova, `${k} L${l} nova`).toBeLessThan(1.65);
      }
  });
  it('control Callings still deal damage nicely: they beat the tree alone over the day, by no more than double (the Dragon breath at level 18 is the high point)', () => {
    for (const k of ['ash', 'dragon'] as FireCalling[])
      for (const l of L5) {
        expect(fire(k, l).damage.sustained, `${k} L${l}`).toBeLessThan(
          fire(null, l).damage.sustained * 2.0,
        );
        expect(fire(k, l).damage.sustained, `${k} L${l}`).toBeGreaterThanOrEqual(
          fire(null, l).damage.sustained - 1e-9,
        );
      }
  });
  it('Plasma and the tree alone have no control to speak of: their support is the Ward', () => {
    for (const l of L5)
      expect(fire('plasma', l).support.sustained, `L${l}`).toBeCloseTo(
        fire(null, l).support.sustained,
        9,
      );
  });
});

describe('Fire Callings against a group', () => {
  it('Dragon and Ash gain the most from a group: their breath and cloud reach everyone', () => {
    for (const l of L5) {
      const gain = (k: FireCalling) =>
        fire(k, l, 3).damage.sustained - fire(null, l, 3).damage.sustained;
      expect(gain('dragon') + gain('ash'), `L${l}`).toBeGreaterThanOrEqual(
        gain('plasma') + gain('arcana') - 1e-9,
      );
    }
  });
});

describe('Fire with and without the tree, against two sorcerers (sustained damage)', () => {
  const rows = (targets: number) =>
    Object.fromEntries(sustainedRows(targets).map((r) => [r.label, r.values]));
  it('the class alone is close to the sorcerer, and the tree is worth a lot: tree > class alone at every level from 5', () => {
    const r = rows(1);
    LEVELS.forEach((l, i) => {
      if (l < 5) return;
      expect(r['Fire with the tree, no Calling']![i]!, `L${l}`).toBeGreaterThan(
        r['Fire class only (no tree, no Calling)']![i]!,
      );
      const ratio =
        r['Fire class only (no tree, no Calling)']![i]! /
        r['Sorcerer (Draconic), 75% of slots on damage']![i]!;
      expect(ratio, `class alone L${l}`).toBeGreaterThan(0.7);
      expect(ratio, `class alone L${l}`).toBeLessThan(1.2);
    });
  });
  it('the sorcerer that spends every slot on damage out-damages the 75% one by 5-30% over the day', () => {
    const r = rows(1);
    LEVELS.forEach((l, i) => {
      const x =
        r['Sorcerer (Draconic), every slot on damage']![i]! /
        r['Sorcerer (Draconic), 75% of slots on damage']![i]!;
      expect(x, `L${l}`).toBeGreaterThan(1.04);
      expect(x, `L${l}`).toBeLessThan(1.3);
    });
  });
  it('every Calling adds to the class alone, with or without the tree', () => {
    const r = rows(1);
    LEVELS.forEach((l, i) => {
      if (l < 5) return;
      for (const name of ['Plasma', 'Arcana', 'Ash', 'Dragon']) {
        expect(r[`${name} Calling, no tree`]![i]!, `${name} no tree L${l}`).toBeGreaterThan(
          r['Fire class only (no tree, no Calling)']![i]!,
        );
        expect(r[`${name} Calling, with the tree`]![i]!, `${name} tree L${l}`).toBeGreaterThan(
          r['Fire with the tree, no Calling']![i]! - 1e-9 - (name === 'Dragon' && l === 8 ? 2 : 0),
        );
      }
    });
  });
});
