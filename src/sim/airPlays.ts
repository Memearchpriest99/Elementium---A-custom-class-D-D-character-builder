import { AIR_BASE_BUILD, elementium, factsOf, takenAt } from './elementium';
import { durabilityOf, elementiumHp, type Durability } from './durability';
import { evaluateAxis, type Play } from './engine';
import { attackOdds } from './math';
import { FRONT_SHARE, enemyHitChance, partyCtx, type PCtx } from './party';
import { damagePerAttack, hitOnYouChance, wardDefense, wardOf, wardSupport } from './primitives';
import { mainModAt, type ClassResult, type Scenario } from './scenario';

/**
 * Elementium Air against the Monk and the Sorcerer (damage), the Monk and the Fighter (durability) and the six healers and supporters
 * (support). Damage is the Elementium damage model plus the Calling's plays where they beat just firing bolts. Air wears light armor
 * (studded leather, 12 + Dexterity), so it is hit often; what makes it hard to hit is the evasion in its own tree (Windshear Ward, Eye of the
 * Storm) and in the Trickery Calling, measured as attacks that miss, are made with disadvantage, or are redirected. The numbers restate the Air Calling text.
 */
export type AirCalling = 'sound' | 'trickery' | null;

export const AIR = {
  /** Air's armor class: studded leather and the main (Dexterity) modifier. */
  ac: (level: number) => 12 + mainModAt(level),
  /** Sound, Resonance: extra thunder damage on the first bolt that hits the marked creature each turn: Dexterity modifier, plus half the proficiency bonus from level 7. */
  resonance: (c: PCtx) => c.mod + (c.level >= 7 ? Math.floor(c.prof / 2) : 0),
  /** Trickery, Mirage: how many creatures it can deceive (two from level 7, three from level 15). */
  mirage: (level: number) => (level >= 15 ? 3 : level >= 7 ? 2 : 1),
  /** Share of enemy attacks that are melee (Windshear Ward's retreat makes those miss). */
  melee: 0.5,
  /** Imprints (level 10) add about this much to the Calling's value. */
  imprintGain: 1.15,
};

/** Air's own defence from the tree and class: the Ward, Windshear Ward, and Elemental Body with Eye of the Storm. */
export function airDefensePlays(has: (id: string) => boolean, level: number): Play[] {
  const plays: Play[] = [];
  plays.push({
    name: 'Elemental Ward',
    lane: 'reaction',
    from: 2,
    chi: 1,
    rounds: 1,
    per: { defense: wardDefense },
  });
  if (has('element-air-wind-5')) {
    // Windshear Ward: move out of reach and a melee attack misses outright; a ranged one is only reduced
    // once per combat; the rest of the fight it is an ordinary Ward
    plays.push({
      name: 'Windshear Ward',
      lane: 'reaction',
      from: 2,
      chi: 1,
      rounds: 1,
      pool: { id: 'windshear', per: 'encounter', n: () => 1 },
      per: {
        defense: (c) =>
          hitOnYouChance(c) *
          (AIR.melee * damagePerAttack(c) +
            (1 - AIR.melee) * Math.min(wardOf(c), damagePerAttack(c))),
      },
    });
  }
  if (level >= 14) {
    const eye = has('element-air-wind-8');
    plays.push({
      name: 'Elemental Body',
      lane: 'bonus',
      from: 14,
      chi: 5,
      rounds: 3,
      pool: { id: 'body', per: 'encounter', n: () => 1 },
      per: {
        // temporary hit points over the fight; Eye of the Storm gives ranged attacks disadvantage
        defense: (c) =>
          (2 * c.level) / 3 +
          (eye
            ? (1 - AIR.melee) *
              FRONT_SHARE *
              c.enemy.total *
              (enemyHitChance(c, c.selfAc) - enemyHitChance(c, c.selfAc) ** 2)
            : 0),
      },
    });
  }
  return plays;
}

export function callingPlays(kind: AirCalling, bolt: (c: PCtx) => number): Play[] {
  const gain = (c: PCtx) => (c.level >= 10 ? AIR.imprintGain : 1);
  const free = (id: string) => ({ id, per: 'encounter' as const, n: () => 1 });
  const twice = (play: Omit<Play, 'name'> & { name: string }): Play[] => [
    { ...play, name: `${play.name} (first use)`, pool: free(play.name), chi: undefined } as Play,
    { ...play, chi: 1 } as Play,
  ];
  if (kind === 'sound') {
    // Resonance: the first bolt that hits the marked creature each turn deals extra thunder damage; it lasts the fight
    return twice({
      name: 'Resonance',
      lane: 'bonus',
      from: 3,
      rounds: 3,
      conc: true,
      per: { damage: (c: PCtx) => bolt(c) * AIR.resonance(c) * gain(c) },
    });
  }
  if (kind === 'trickery') {
    // Mirage: a creature that fails a Wisdom save attacks you with disadvantage, and the first attack roll each ally makes against it each turn has advantage (the first two from level 15)
    const mirage = {
      name: 'Mirage',
      lane: 'bonus' as const,
      from: 3,
      rounds: 3,
      conc: true,
      per: {
        defense: (c: PCtx) => {
          const h = enemyHitChance(c, c.selfAc);
          return (
            c.pFail *
            Math.min(1, AIR.mirage(c.level) / c.T) *
            FRONT_SHARE *
            c.enemy.total *
            (h - h * h) *
            gain(c)
          );
        },
        support: (c: PCtx) =>
          c.pFail *
          c.allies *
          (c.level >= 15 ? Math.min(2, c.ally.attacks) : 1) *
          c.ally.perAttack *
          c.advGain *
          gain(c),
      },
    };
    return twice(mirage);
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

export interface AirResult {
  damage: ClassResult;
  support: ClassResult;
  defense: Durability;
}

export function evaluateAir(s: Scenario, calling: AirCalling = null): AirResult {
  const build = AIR_BASE_BUILD;
  const taken = new Set(takenAt(build, s.level));
  const has = (id: string) => taken.has(id);
  const ac = AIR.ac(s.level);
  const facts = factsOf(build, s);
  const c: PCtx = { ...partyCtx(s, mainModAt(s.level)), selfAc: ac };
  const res = { kind: 'chi' as const, max: facts.chiMax };
  const base = elementium(build)(s);
  // chance at least one bolt of the Action hits (Resonance and the like trigger once per turn)
  const bolt = (p: PCtx) =>
    1 - (1 - attackOdds(facts.atk, p.tgt.ac, facts.critMin).pHit) ** facts.uses;
  const bolts: Play = {
    name: 'Bolts',
    lane: 'action',
    rounds: 1,
    per: { damage: () => base.atWill },
  };
  const plays = callingPlays(calling, bolt);
  const without = evaluateAxis([bolts], res, c, 'damage');
  const withC = evaluateAxis([bolts, ...plays], res, c, 'damage');
  const damage = {
    burst: base.burst + (withC.burst - without.burst),
    nova: base.nova + (withC.nova - without.nova),
    sustained: base.sustained + (withC.sustained - without.sustained),
    atWill: base.atWill,
  };
  const support = evaluateAxis([ward, ...plays], res, c, 'support');
  const defense = durabilityOf(
    ac,
    elementiumHp(s.level),
    [...airDefensePlays(has, s.level), ...plays],
    res,
    s,
  );
  return { damage, support, defense };
}
