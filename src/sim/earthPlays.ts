import { EARTH_BASE_BUILD, elementium, factsOf, takenAt } from './elementium';
import { durabilityOf, elementiumHp, type Durability } from './durability';
import { evaluateAxis, type Axis, type Play } from './engine';
import { attackOdds } from './math';
import { HEAL_EFFICIENCY as EFF, hitsTaken, partyCtx, type PCtx } from './party';
import { damagePerAttack, hitOnYouChance, wardDefense, wardOf, wardSupport } from './primitives';
import { mainModAt, type ClassResult, type Scenario } from './scenario';

/**
 * Elementium Earth against the Fighter, Barbarian and Paladin. Damage is the Elementium damage model (`elementium.ts`) plus the
 * Calling's plays where they beat just firing bolts; support and durability are plays in the same engine as the other elements.
 * Earth wears medium armor and no shield (armor class 15 with a chain shirt at level 2, 17 from level 5), so it takes more hits than
 * the heavy-armor classes and has to make it up with its Ward, its tree and its Calling. The numbers restate the Earth Calling text.
 */
export type EarthCalling = 'sand' | 'glass' | 'space' | 'gravitation' | null;

export const EARTH = {
  /** Earth's armor class: chain shirt at level 2, half plate from level 5. */
  ac: (level: number) => (level >= 5 ? 17 : 15),
  /** Sand: damage per turn to each creature the storm scours: 2d6. */
  sandDamage: (level: number) => (level >= 0 ? 7 : 0),
  /** Sand: how many creatures the storm can scour at once. */
  sandCap: 2,
  /** Glass: slashing damage to a creature that hits you in melee or that you Ward: Strength modifier + proficiency bonus. */
  glassRetaliation: (c: PCtx) => c.mod + c.prof,
  /** Gravitation: damage per turn to the marked creature while it is near you: Strength modifier plus half the proficiency bonus. */
  gravityCrush: (c: PCtx) => c.mod + Math.floor(c.prof / 2),
  /** Imprints (level 10) add about this much to the Calling's value. */
  imprintGain: 1.15,
};

const boltUses = (level: number) => (level >= 11 ? 4 : level >= 5 ? 3 : 1);
function boltOdds(c: PCtx) {
  const o = attackOdds(c.atk + 1, c.tgt.ac, 20);
  return { ...o, anyHit: 1 - (1 - o.pHit) ** boltUses(c.level) };
}

/** Earth's own defence from the tree and class: the Ward, Granite Ward, Ward Surge, and Elemental Body with Bedrock. */
export function earthDefensePlays(has: (id: string) => boolean, level: number): Play[] {
  const plays: Play[] = [];
  plays.push({
    name: 'Elemental Ward',
    lane: 'reaction',
    from: 2,
    chi: 1,
    rounds: 1,
    per: { defense: wardDefense },
  });
  if (has('outer-earth-defense-d'))
    plays.push({
      name: 'Elemental Ward (Ward Surge, free)',
      lane: 'reaction',
      from: 2,
      pool: { id: 'ward-surge', per: 'short', n: () => 1 },
      rounds: 1,
      per: { defense: wardDefense },
    });
  if (has('element-earth-mountain-5')) {
    // Granite Ward: temporary hit points of twice the level and an extra level of reduction
    plays.push({
      name: 'Granite Ward',
      lane: 'reaction',
      from: 2,
      chi: 1,
      rounds: 1,
      per: {
        defense: (c) => hitOnYouChance(c) * Math.min(wardOf(c) + 3 * c.level, damagePerAttack(c)),
      },
    });
  }
  if (level >= 14) {
    const resilient = has('outer-earth-defense-f') ? 1 : 0;
    const bedrock = has('element-earth-mountain-8');
    plays.push({
      name: 'Elemental Body',
      lane: 'bonus',
      from: 14,
      chi: 5,
      rounds: 3,
      pool: { id: 'body', per: 'encounter', n: () => 1 },
      per: {
        defense: (c) =>
          ((2 + resilient) * c.level) / 3 +
          (bedrock ? hitOnYouChance(c) * Math.min(c.level, damagePerAttack(c)) : 0),
      }, // temporary hit points spread over the fight; Bedrock reduces the first hit each round by the level
    });
  }
  return plays;
}

export function callingPlays(kind: EarthCalling): Play[] {
  const gain = (c: PCtx) => (c.level >= 10 ? EARTH.imprintGain : 1);
  const free = (id: string) => ({ id, per: 'encounter' as const, n: () => 1 });
  const twice = (play: Omit<Play, 'name'> & { name: string }): Play[] => [
    { ...play, name: `${play.name} (first use)`, pool: free(play.name), chi: undefined } as Play,
    { ...play, chi: 1 } as Play,
  ];
  if (kind === 'sand') {
    // a cloud of scouring sand: up to two creatures take damage each turn, and a failed Constitution save lowers their armor class by 2
    const sand = {
      name: 'Sandstorm',
      lane: 'bonus' as const,
      from: 3,
      rounds: 3,
      conc: true,
      per: {
        damage: (c: PCtx) => Math.min(c.T, EARTH.sandCap) * EARTH.sandDamage(c.level),
        // temporary hit points of twice the proficiency bonus when the storm appears, spread over the fight
        defense: (c: PCtx) => (2 * c.prof) / 3,
        // lower armor class: allies hit more often
        support: (c: PCtx) =>
          ((Math.min(c.T, EARTH.sandCap) *
            c.pFail *
            c.allies *
            c.ally.dpr *
            (2 / 20 / c.ally.hit)) /
            Math.max(1, c.T)) *
          gain(c),
      },
    };
    return [
      { ...sand, name: 'Sandstorm (first use)', pool: free('sandstorm') },
      { ...sand, chi: 2 },
    ];
  }
  if (kind === 'glass') {
    // shards of glass cover you: a creature that hits you in melee, or that you Ward, takes slashing damage
    const hits = (c: PCtx) => hitsTaken(c, c.selfAc) + hitOnYouChance(c) * 0.5; // plus a Ward on most rounds
    return twice({
      name: 'Shard Skin',
      lane: 'bonus',
      from: 3,
      rounds: 3,
      conc: true,
      per: { damage: (c: PCtx) => hits(c) * EARTH.glassRetaliation(c) * gain(c) },
    });
  }
  if (kind === 'space') {
    // fold space: teleport yourself or an ally 15 feet; your first bolt that turn has advantage. Damage is the one turn; the ally move and
    // the fold out of reach are worth part of an enemy attack and last the fight, so they are a separate play of the same cast
    const adv = (c: PCtx) => {
      const o = boltOdds(c);
      return (1 - (1 - o.pHit) ** 2 - o.pHit) * 4.5;
    };
    // Fold itself cuts one creature next to where you arrive (the Strength modifier)
    const rift = (c: PCtx) => c.mod * gain(c);
    const free = { id: 'fold', per: 'encounter' as const, n: () => 1 };
    const support = {
      support: (c: PCtx) => 0.3 * damagePerAttack(c) * gain(c),
      defense: (c: PCtx) => (hitOnYouChance(c) * damagePerAttack(c)) / 3,
    };
    return [
      {
        name: 'Fold (first use)',
        lane: 'bonus',
        from: 3,
        rounds: 1,
        pool: free,
        per: { damage: (c: PCtx) => adv(c) + rift(c) },
      },
      {
        name: 'Fold',
        lane: 'bonus',
        from: 3,
        rounds: 1,
        chi: 1,
        per: { damage: (c: PCtx) => adv(c) + rift(c) },
      },
      {
        name: 'Fold (first use, ally move)',
        lane: 'bonus',
        from: 3,
        rounds: 3,
        conc: true,
        pool: free,
        per: support,
      },
      {
        name: 'Fold (ally move)',
        lane: 'bonus',
        from: 3,
        rounds: 3,
        conc: true,
        chi: 1,
        per: support,
      },
    ];
  }
  if (kind === 'gravitation') {
    // a mass mark: the marked creature is crushed each turn and its damage to you is halved; its attacks on others have disadvantage
    const mark = {
      name: 'Gravity Mark',
      lane: 'bonus' as const,
      from: 3,
      rounds: 3,
      conc: true,
      per: {
        damage: (c: PCtx) => EARTH.gravityCrush(c) * gain(c),
        // damage from the marked creature is reduced by the proficiency bonus on each hit (it is one of the T enemies)
        defense: (c: PCtx) => (hitsTaken(c, c.selfAc) / c.T) * c.prof * gain(c),
        support: (c: PCtx) => (1 - 0.5) * c.enemy.per * (1 - c.enemy.hit) * gain(c),
      },
    };
    return [
      { ...mark, name: 'Gravity Mark (first use)', pool: free('gravity-mark') },
      { ...mark, chi: 1 },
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

export interface EarthResult {
  damage: ClassResult;
  support: ClassResult;
  defense: Durability;
}

export function evaluateEarth(s: Scenario, calling: EarthCalling = null): EarthResult {
  const build = EARTH_BASE_BUILD;
  const taken = new Set(takenAt(build, s.level));
  const has = (id: string) => taken.has(id);
  const ac = EARTH.ac(s.level);
  const c: PCtx = { ...partyCtx(s, mainModAt(s.level)), selfAc: ac };
  const res = { kind: 'chi' as const, max: factsOf(build, s).chiMax };
  const base = elementium(build)(s);
  const bolts: Play = {
    name: 'Bolts',
    lane: 'action',
    rounds: 1,
    per: { damage: () => base.atWill },
  };
  const plays = callingPlays(calling);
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
    [...earthDefensePlays(has, s.level), ...plays],
    res,
    s,
  );
  void EFF;
  return { damage, support, defense };
}

export type { Axis };
