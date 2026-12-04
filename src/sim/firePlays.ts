import { sorcerer } from './casters';
import { FIRE_BUILD, elementium, factsOf } from './elementium';
import { evaluateAxis, type Play } from './engine';
import { SORCERER_SUPPORT, evaluateBuild } from './healers';
import { attackOdds, failChance, saveDamage } from './math';
import { cover, partyCtx, type PCtx } from './party';
import { wardSupport } from './primitives';
import { mainModAt, profAt, type ClassResult, type Scenario } from './scenario';
import type { Axis } from './engine';

/**
 * Elementium Fire with a Calling, against the Draconic Sorcerer. The Fire tree and its damage are the Elementium damage model
 * (`elementium.ts`); each Calling adds plays in the same engine as the Water Callings. A Calling's damage is counted only where it
 * beats just firing bolts (an action spent on a breath or a cloud gives up that round's bolts), so it never stacks on top of them.
 * The numbers below restate the Fire Calling text in `masterCalling.json`.
 */
export type FireCalling = 'plasma' | 'arcana' | 'ash' | 'dragon' | null;

export const FIRE = {
  /** Plasma: average extra damage of one Overcharge (before hit chance and critical hits): 1d6 per Elementium level. */
  overchargeExtra: (c: PCtx) => 3.5 * c.level,
  /** Plasma: uses per long rest, one less than the proficiency bonus. */
  overchargeUses: (level: number) => Math.max(1, profAt(level) - 1),
  /** Arcana: the Brand's extra damage per turn: Charisma modifier plus 1d8 for every four Elementium levels. */
  brandExtra: (c: PCtx) => c.mod + 4.5 * Math.floor(c.level / 4),
  /** Arcana: share of an enemy's attacks that are aimed at the Elementium (a party of four). */
  selfShare: 0.25,
  /** Dragon: average damage of the breath (before the save): 1d10 per Elementium level. */
  breathAvg: (c: PCtx) => 5.5 * c.level,
  /** Ash: average damage per turn of the cloud's embers on a creature in it: 1d6 per two Elementium levels (at least one). */
  embersAvg: (c: PCtx) => 3.5 * Math.max(1, Math.floor(c.level / 2)),
  /** Ash: creatures the cloud can affect at once (three from level 18). */
  ashCap: (level: number) => (level >= 18 ? 3 : 2),
  /** Dragon: enemies a breath typically catches: a 15-foot cone reaches two, the 20-foot cone of the Apex two and a half. */
  coneReach: (level: number) => (level >= 15 ? 2.5 : 2),
  /** Dragon: average uses of the breath per three-round fight when it recharges on a 5 or 6 (rolled at the start of each of your turns). */
  breathUses: 1 + 1 / 3 + 1 / 3,
  /** Dragon: the fear save is a Wisdom save with this much added to the DC (the Apex adds more). */
  fearDcBonus: (level: number) => (level >= 15 ? 4 : 2),
  /** Imprints (level 10) add about this much to the Calling's value. */
  imprintGain: 1.15,
};

const boltUses = (level: number) => (level >= 11 ? 4 : level >= 5 ? 3 : 1);
/** Fire bolt odds: proficiency + Charisma, plus (with the tree) Steady Aim, and a critical hit on 19-20 once Lethal Edge is taken (level 5). */
function boltOdds(c: PCtx, tree: boolean) {
  const o = attackOdds(c.atk + (tree ? 1 : 0), c.tgt.ac, tree && c.level >= 5 ? 19 : 20);
  const anyHit = 1 - (1 - o.pHit) ** boltUses(c.level);
  return { ...o, anyHit, mult: 1 + o.pCrit / o.pHit };
}

export function callingPlays(kind: FireCalling, tree = true): Play[] {
  const gain = (c: PCtx) => (c.level >= 10 ? FIRE.imprintGain : 1);
  if (kind === 'plasma') {
    return [
      {
        // Overcharge rides on a bolt (it takes no action), so it sits in the reaction lane, which has room beside the action
        name: 'Overcharge',
        lane: 'reaction',
        from: 3,
        chi: 1,
        rounds: 1,
        pool: { id: 'overcharge', per: 'long', n: FIRE.overchargeUses },
        per: {
          damage: (c) => {
            const b = boltOdds(c, tree);
            return b.anyHit * FIRE.overchargeExtra(c) * b.mult * gain(c);
          },
        },
      },
    ];
  }
  if (kind === 'arcana') {
    const brand = {
      lane: 'bonus' as const,
      from: 3,
      rounds: 3,
      conc: true, // one branded creature at a time
      per: {
        damage: (c: PCtx) => boltOdds(c, tree).anyHit * FIRE.brandExtra(c),
        // the branded creature's attacks against the Elementium have disadvantage
        support: (c: PCtx) => FIRE.selfShare * c.enemy.per * (1 - c.enemy.hit),
      },
    };
    return [
      {
        ...brand,
        name: 'Arcane Brand (first use)',
        pool: { id: 'brand', per: 'encounter', n: () => 1 },
      },
      { ...brand, name: 'Arcane Brand', chi: 1 },
    ];
  }
  if (kind === 'ash') {
    const ash = {
      lane: 'action' as const,
      from: 3,
      rounds: 3,
      conc: true, // one cloud at a time
      per: {
        damage: (c: PCtx) =>
          Math.min(c.T, FIRE.ashCap(c.level)) * FIRE.embersAvg(c) +
          (c.level >= 15 ? Math.min(c.T, FIRE.ashCap(c.level)) * saveDamage(7, c.pFail, true) : 0),
        // ash in the eyes: disadvantage on its attack rolls this turn, a fresh save each turn
        support: (c: PCtx) =>
          Math.min(c.T, FIRE.ashCap(c.level)) * c.pFail * c.enemy.per * (1 - c.enemy.hit) * gain(c),
      },
    };
    return [
      {
        ...ash,
        name: 'Ashfall (first use)',
        pool: { id: 'ashfall', per: 'encounter', n: () => 1 },
      },
      { ...ash, name: 'Ashfall', chi: 2 },
    ];
  }
  if (kind === 'dragon') {
    const reach = (c: PCtx) => Math.min(c.T, FIRE.coneReach(c.level));
    const breath = (c: PCtx) => reach(c) * saveDamage(FIRE.breathAvg(c), c.pFail, true);
    // each axis is measured on its own, so the instant damage and the three-round fear are separate plays of the same cast
    const damage = { damage: breath };
    const fear = {
      support: (c: PCtx) => {
        const pFear = failChance(c.dc + FIRE.fearDcBonus(c.level), c.tgt.saveBonus);
        return (reach(c) * c.enemy.per * (1 - c.enemy.hit) * cover(pFear, 3) * gain(c)) / 3;
      },
    };
    // the breath recharges on a 5 or 6 instead of costing chi: about 1.7 uses in a three-round fight
    const recharge = { id: 'breath', per: 'encounter' as const, n: () => FIRE.breathUses };
    return [
      { name: "Dragon's Breath", lane: 'action', from: 3, rounds: 1, pool: recharge, per: damage },
      {
        name: "Dragon's Breath (fear)",
        lane: 'action',
        from: 3,
        rounds: 3,
        conc: true,
        pool: recharge,
        per: fear,
      },
    ];
  }
  return [];
}

const ward: Play = {
  name: 'Elemental Ward',
  lane: 'reaction',
  from: 2,
  chi: 1,
  rounds: 1,
  per: { support: (c) => wardSupport(c) },
};

/** The Fire class with none of the tree's nodes taken: bolts, Blast, chi and Body only. */
export const FIRE_NO_TREE = {
  ...FIRE_BUILD,
  id: 'elementium-fire-no-tree',
  label: 'Elementium (Fire Master, no tree)',
  order: FIRE_BUILD.order.map(() => 'inner-r1-02'),
};

export function evaluateFire(
  s: Scenario,
  calling: FireCalling = null,
  tree = true,
): Record<Axis, ClassResult> {
  const build = tree ? FIRE_BUILD : FIRE_NO_TREE;
  const c = partyCtx(s, mainModAt(s.level));
  const res = { kind: 'chi' as const, max: factsOf(build, s).chiMax };
  const base = elementium(build)(s);
  const bolts: Play = {
    name: 'Bolts',
    lane: 'action',
    rounds: 1,
    per: { damage: () => base.atWill },
  };
  const plays = callingPlays(calling, tree);
  const without = evaluateAxis([bolts], res, c, 'damage');
  const withC = evaluateAxis([bolts, ...plays], res, c, 'damage');
  const damage = {
    burst: base.burst + (withC.burst - without.burst),
    nova: base.nova + (withC.nova - without.nova),
    sustained: base.sustained + (withC.sustained - without.sustained),
    atWill: base.atWill,
  };
  const zero = { burst: 0, nova: 0, sustained: 0, atWill: 0 };
  return { damage, heal: zero, support: evaluateAxis([ward, ...plays], res, c, 'support') };
}

/** The Draconic Sorcerer on all three axes: damage from the `sorcerer` model, control from its spells, no healing. */
export function evaluateSorcerer(s: Scenario): Record<Axis, ClassResult> {
  return {
    damage: sorcerer(s),
    heal: { burst: 0, nova: 0, sustained: 0, atWill: 0 },
    support: evaluateBuild(SORCERER_SUPPORT, s).support,
  };
}

/** Plasma's price: hit points lost per day when every Overcharge is used (a quarter of the extra damage each time, an eighth from the Apex). */
export const overchargeBacklash = (level: number) => {
  const prof = profAt(level);
  const extra = FIRE.overchargeExtra({ level, prof } as PCtx);
  return FIRE.overchargeUses(level) * extra * (level >= 15 ? 0.125 : 0.25);
};
