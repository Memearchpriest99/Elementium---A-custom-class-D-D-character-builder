import { describe, expect, it } from 'vitest';
import { bestSpell, SLOTS } from './casters';
import {
  EARTH_BASE_BUILD,
  FIRE_BUILD,
  METAL_BLADE_BUILD,
  WOOD_ANIMAL_BUILD,
  WOOD_KNOWLEDGE_BUILD,
  TUNING,
  buildIssues,
  elementium,
  factsOf,
  resetTuning,
  takenAt,
} from './elementium';
import { COMPARISON, CONTENDERS } from './index';
import { fighter, monk } from './martial';
import { atLeast, attackOdds, failChance, hitDistribution, saveDamage } from './math';
import { LEVELS, mainModAt, profAt, targetAt, type Scenario } from './scenario';

const sc = (level: number, over: Partial<Scenario> = {}): Scenario => ({
  level,
  targets: 1,
  acOffset: 0,
  ...over,
});

describe('math', () => {
  it('hits on 65% with +5 against AC 13 and crits on a 20', () => {
    expect(attackOdds(5, 13)).toEqual({ pHit: 0.65, pCrit: 0.05 });
  });
  it('always hits on a 20 and always misses on a 1', () => {
    expect(attackOdds(-5, 30).pHit).toBe(0.05);
    expect(attackOdds(30, 5).pHit).toBe(0.95);
  });
  it('a wider crit range also widens the hit chance floor', () => {
    expect(attackOdds(-5, 30, 19)).toEqual({ pHit: 0.1, pCrit: 0.1 });
  });
  it('fails a save when d20 + bonus is below the DC', () => {
    expect(failChance(15, 5)).toBe(0.45); // needs a 10 or better: 11 numbers pass, 9 fail
    expect(failChance(5, 20)).toBe(0);
    expect(failChance(40, 0)).toBe(1);
  });
  it('half damage on a successful save', () => {
    expect(saveDamage(20, 0.5, true)).toBe(15);
    expect(saveDamage(20, 0.5, false)).toBe(10);
  });
  it('the hit distribution sums to one', () => {
    const d = hitDistribution([0.5, 0.7, 0.2]);
    expect(d.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 10);
    expect(atLeast(d, 0)).toBeCloseTo(1, 10);
    expect(atLeast(d, 1)).toBeCloseTo(1 - 0.5 * 0.3 * 0.8, 10);
  });
});

describe('scenario', () => {
  it('uses the 5e proficiency bonus and the benchmark AC by level', () => {
    expect(LEVELS.map(profAt)).toEqual([2, 3, 3, 4, 5, 6]);
    expect(LEVELS.map((l) => targetAt(l).ac)).toEqual([13, 15, 16, 17, 18, 19]);
    expect(LEVELS.map(mainModAt)).toEqual([3, 4, 5, 5, 5, 5]);
  });
});

describe('martial models, checked by hand', () => {
  it('level 2 fighter: +5 vs AC 13, 2d6 (GWF) + 3, crit on 20', () => {
    const r = fighter(sc(2));
    expect(r.atWill).toBeCloseTo(0.65 * (7.333 + 3) + 0.05 * 7.333, 3);
    expect(r.burst).toBeCloseTo(2 * r.atWill, 6); // Action Surge doubles the Attack action
  });
  it('level 18 fighter: three attacks, crit on 18-20, Action Surge twice per rest', () => {
    const r = fighter(sc(18));
    const per = 0.65 * (7.333 + 5) + 0.15 * 7.333;
    expect(r.atWill).toBeCloseTo(3 * per, 2);
    expect(r.sustained).toBeCloseTo(3 * per * (1 + 6 / 18), 2);
  });
  it('level 5 monk: three strikes at will, four with Flurry of Blows', () => {
    const strike = 0.65 * (3.5 + 4) + 0.05 * 3.5;
    const r = monk(sc(5));
    expect(r.atWill).toBeCloseTo(3 * strike, 6);
    expect(r.burst).toBeCloseTo(4 * strike, 6);
  });
  it('monk ki runs out at low level but not once ki covers a six-round window', () => {
    const lowKi = monk(sc(2)),
      highKi = monk(sc(8));
    expect(lowKi.sustained).toBeLessThan(lowKi.burst);
    expect(highKi.sustained).toBeCloseTo(highKi.burst, 6);
  });
});

describe('caster models', () => {
  it('uses the real full-caster slot table', () => {
    expect(SLOTS[18]!.reduce((a, b) => a + b, 0)).toBe(4 + 3 + 3 + 3 + 3 + 1 + 1 + 1 + 1);
    expect(SLOTS[11]).toEqual([4, 3, 3, 3, 2, 1]);
  });
  it('picks the best damage spell per slot: Fireball in a 3rd-level slot, Meteor Swarm in a 9th', () => {
    expect(bestSpell('wizard', 3, sc(5)).name).toBe('Fireball');
    expect(bestSpell('wizard', 9, sc(18)).name).toBe('Meteor Swarm');
  });
  it('a level 2 caster bursts with Magic Missile: three darts of 1d4+1', () => {
    expect(bestSpell('wizard', 1, sc(2)).damage).toBeCloseTo(3 * 3.5, 6);
  });
  it('area spells scale with the number of targets, bolts and weapon attacks do not', () => {
    expect(bestSpell('wizard', 3, sc(5, { targets: 3 })).damage).toBeGreaterThan(
      2.5 * bestSpell('wizard', 3, sc(5)).damage * 0.9,
    );
    expect(fighter(sc(8, { targets: 3 })).atWill).toBe(fighter(sc(8)).atWill);
  });
});

describe('Elementium builds', () => {
  it('are legal under the real tree rules and fit the level 20 pool', () => {
    expect(buildIssues(FIRE_BUILD)).toEqual([]);
    expect(buildIssues(METAL_BLADE_BUILD)).toEqual([]);
    expect(buildIssues(WOOD_ANIMAL_BUILD)).toEqual([]);
    expect(buildIssues(WOOD_KNOWLEDGE_BUILD)).toEqual([]);
    expect(buildIssues(EARTH_BASE_BUILD)).toEqual([]);
  });
  it('a Master has level + level/2 points: 3 at level 2, 7 at level 5, 16 at level 11', () => {
    expect([2, 5, 11, 18].map((l) => takenAt(FIRE_BUILD, l).length - 1)).toEqual([3, 7, 16, 27]);
  });
  it('reads attack bonus, chi and bolts per action from the character at each level', () => {
    expect(factsOf(FIRE_BUILD, sc(2))).toMatchObject({ atk: 5, chiMax: 5, uses: 1, critMin: 20 });
    // level 5: 3 proficiency + 4 Cha + 1 Steady Aim; 5 + 3 + 1 Attunement chi; Advanced Bender gives three uses
    expect(factsOf(FIRE_BUILD, sc(5))).toMatchObject({ atk: 8, chiMax: 9, uses: 3, critMin: 19 });
    expect(factsOf(FIRE_BUILD, sc(11)).uses).toBe(4);
  });
  it('Blade Swarm needs the level 3 Calling; blades are half proficiency in number, d4 (d6 with the Cleaver Imprint), persistent from the Apex', () => {
    expect(factsOf(METAL_BLADE_BUILD, sc(2)).minion).toBeNull();
    expect(factsOf(METAL_BLADE_BUILD, sc(5)).minion).toMatchObject({
      count: 1,
      die: 2.5,
      persists: false,
    }); // half proficiency, d4
    expect(factsOf(METAL_BLADE_BUILD, sc(8)).minion).toMatchObject({ count: 1, die: 2.5 });
    expect(factsOf(METAL_BLADE_BUILD, sc(11)).minion).toMatchObject({ count: 2, die: 3.5 }); // the Cleaver Imprint makes the die a d6
    expect(factsOf(METAL_BLADE_BUILD, sc(15)).minion).toMatchObject({
      count: 2,
      die: 3.5,
      persists: true,
    }); // Endless Armory: no expiry, no bigger die
  });
  it('a Fire Master has no area-damage engine before level 5 (Blast comes with Advanced Bender)', () => {
    expect(elementium(FIRE_BUILD)(sc(2, { targets: 3 })).atWill).toBeCloseTo(
      elementium(FIRE_BUILD)(sc(2)).atWill,
      6,
    );
  });
  it('one Blast per Action (the class rule) keeps a Fire Master below the old a-Blast-on-every-use reading against a group', () => {
    const capped = elementium(FIRE_BUILD)(sc(11, { targets: 3 })).sustained;
    const open = elementium(FIRE_BUILD)(sc(11, { targets: 3, blastCap: Infinity })).sustained;
    expect(capped).toBeLessThan(open);
  });
  it('the free bonus-action bolt before level 5 lifts level 2 at will to two bolts', () => {
    expect(elementium(FIRE_BUILD)(sc(2)).atWill).toBeCloseTo(2 * 3.15, 6);
  });
});

describe('Wood builds', () => {
  it('the Heartwood Beast hits for 1d8 + Wisdom, attacks twice from level 7, and the Wolf Imprint adds advantage and a second, non-attacking beast at the Apex', () => {
    expect(factsOf(WOOD_ANIMAL_BUILD, sc(2)).minion).toBeNull();
    expect(factsOf(WOOD_ANIMAL_BUILD, sc(5)).minion).toMatchObject({
      count: 1,
      die: 4.5,
      flat: 4,
      adv: false,
      persists: false,
    });
    expect(factsOf(WOOD_ANIMAL_BUILD, sc(8)).minion).toMatchObject({
      count: 2,
      flat: 5,
      adv: false,
    });
    expect(factsOf(WOOD_ANIMAL_BUILD, sc(11)).minion).toMatchObject({
      count: 2,
      adv: true,
      persists: false,
    });
    expect(factsOf(WOOD_ANIMAL_BUILD, sc(15)).minion).toMatchObject({
      count: 2,
      adv: true,
      persists: true,
    }); // the second beast does not attack
  });
  it('a destroyed Wild Heart beast must be summoned again with an Action, which costs the Animal build damage', () => {
    const m = elementium(WOOD_ANIMAL_BUILD);
    const withAttrition = m(sc(15)).atWill;
    TUNING.beastDownPerFight = 0;
    const never = m(sc(15)).atWill;
    resetTuning();
    expect(withAttrition).toBeLessThan(never);
    expect(m(sc(15)).atWill).toBeCloseTo(withAttrition, 6);
  });
  it('the Knowledge build has no minion; the Archivist bonus starts at level 10', () => {
    expect(factsOf(WOOD_KNOWLEDGE_BUILD, sc(15)).minion).toBeNull();
    const m = elementium(WOOD_KNOWLEDGE_BUILD);
    const noArchivist = elementium({ ...WOOD_KNOWLEDGE_BUILD, archivist: false });
    expect(m(sc(8)).atWill).toBeCloseTo(noArchivist(sc(8)).atWill, 6);
    expect(m(sc(11)).atWill).toBeGreaterThan(noArchivist(sc(11)).atWill);
  });
});

describe('every contender', () => {
  const metrics = ['burst', 'nova', 'sustained', 'atWill'] as const;
  it('does positive damage in every measure at every level', () => {
    for (const c of CONTENDERS)
      for (const l of LEVELS) for (const m of metrics) expect(c.model(sc(l))[m]).toBeGreaterThan(0);
  });
  it('does at least its at-will damage in every other measure', () => {
    for (const c of CONTENDERS) {
      for (const l of LEVELS) {
        const r = c.model(sc(l));
        // Round 1 has no damage over time yet, while at-will averages three rounds, so a build with lasting dots (Thorn Bolts,
        // Inferno Bolts) can trail its own at-will average slightly in round 1.
        expect(r.burst, `${c.label} L${l} burst`).toBeGreaterThanOrEqual(
          (c.elementium ? 0.9 : 1) * r.atWill - 1e-9,
        );
        expect(r.sustained, `${c.label} L${l} sustained`).toBeGreaterThanOrEqual(r.atWill - 1e-9);
        expect(r.nova, `${c.label} L${l} nova`).toBeGreaterThanOrEqual(r.atWill - 1e-9);
      }
    }
  });
  it('hits harder at higher level (at-will, single target)', () => {
    for (const c of CONTENDERS) {
      const v = LEVELS.map((l) => c.model(sc(l)).atWill);
      v.forEach((x, i) => {
        if (i > 0) expect(x, `${c.label} L${LEVELS[i]}`).toBeGreaterThanOrEqual(v[i - 1]! - 1e-9);
      });
    }
  });
  it('does less against a higher AC', () => {
    for (const c of CONTENDERS)
      for (const l of LEVELS) {
        expect(c.model(sc(l, { acOffset: 3 })).atWill, `${c.label} L${l}`).toBeLessThanOrEqual(
          c.model(sc(l)).atWill + 1e-9,
        );
      }
  });
  it('magic items help the comparison classes and leave Elementium alone', () => {
    for (const c of CONTENDERS) {
      const base = c.model(sc(11)).sustained,
        items = c.model(sc(11, { items: true })).sustained;
      if (c.elementium) expect(items).toBe(base);
      else expect(items, c.label).toBeGreaterThan(base);
    }
  });
  it('is deterministic', () => {
    for (const c of CONTENDERS) expect(c.model(sc(15))).toEqual(c.model(sc(15)));
  });
  it('the comparison group is the four classes asked for', () => {
    expect(COMPARISON.map((c) => c.id)).toEqual(['fighter', 'monk', 'sorcerer', 'wizard']);
  });
});
