import { evaluateAxis, type Play, type Resources } from './engine';
import {
  ENEMY_ATTACKS,
  HEAL_EFFICIENCY as EFF,
  enemyHitChance,
  hitsTaken,
  incoming,
  partyCtx,
  type PCtx,
} from './party';
import { DAY_ROUNDS, DAY, mainModAt, type ClassResult, type Scenario } from './scenario';

/**
 * Durability: how much of the enemy's damage a front-line character takes, and how much of it its own features stop.
 * The character takes `FRONT_SHARE` of the enemies' damage (party.ts), reduced by armor class, then by its mitigation plays
 * (the `defense` axis of the engine: damage prevented or hit points restored to itself, per round). Results:
 *  - `hp` and `ac`;
 *  - `fightLoss`: share of its hit points lost in one three-round fight with everything spent (lower is tougher);
 *  - `dayLoss`: share lost over the whole day's eighteen rounds with no healing from outside (rationed resources);
 *  - `fights`: three-round fights it survives from full hit points (the reciprocal of `fightLoss`).
 * Pre-generated characters: Constitution 14 (+2), +1 per ASI at levels 12 and 16, hit dice by class, the armor each class can wear
 * (heavy armor and a shield for the Fighter and Paladin, from level 5; Elementium Earth wears medium armor and no shield).
 */
export const conMod = (level: number) => (level >= 16 ? 4 : level >= 12 ? 3 : 2);
/** Hit points: the hit die at level 1, then the average rounded up per level, plus Constitution each level. */
export const hitPoints = (level: number, die: number) =>
  die + conMod(level) + (level - 1) * (Math.floor(die / 2) + 1 + conMod(level));
/** Elementium's hit points use the class's floor of 5 per level (the sheet's default). */
export const elementiumHp = (level: number) =>
  8 + conMod(level) + (level - 1) * (5 + conMod(level));

export interface Durability {
  ac: number;
  hp: number;
  /** damage per round taken before mitigation */
  incoming: number;
  prevented: ClassResult;
  fightLoss: number;
  dayLoss: number;
  fights: number;
  /** burst: share of hit points lost in the first round with everything spent */
  burstLoss: number;
}

const cap = (x: number, max: number) => Math.min(x, max);

export function durabilityOf(
  ac: number,
  hp: number,
  plays: Play[],
  res: Resources,
  s: Scenario,
): Durability {
  const c: PCtx = { ...partyCtx(s, mainModAt(s.level)), selfAc: ac };
  const inc = incoming(c, ac);
  const p = evaluateAxis(plays, res, c, 'defense');
  const prevented: ClassResult = {
    burst: cap(p.burst, inc),
    nova: cap(p.nova, inc),
    sustained: cap(p.sustained, inc),
    atWill: cap(p.atWill, inc),
  };
  const fight = DAY.rounds * (inc - prevented.nova);
  return {
    ac,
    hp,
    incoming: inc,
    prevented,
    fightLoss: fight / hp,
    dayLoss: (DAY_ROUNDS * (inc - prevented.sustained)) / hp,
    fights: fight > 0 ? hp / fight : Infinity,
    burstLoss: (inc - prevented.burst) / hp,
  };
}

// -- the three comparison defenders ------------------------------------------------------------------------------

const noSlots: Resources = { kind: 'slots', slots: [] };
/** Heavy armor and a shield: chain mail (16) with the shield at level 2, plate (18) from level 5. The Defense fighting style adds 1. */
const heavyAc = (level: number) => (level >= 5 ? 20 : 18) + 1;

export interface Defender {
  id: string;
  label: string;
  ac: (level: number) => number;
  hp: (level: number) => number;
  plays: Play[];
  res: (level: number) => Resources;
}

export const FIGHTER_DEFENDER: Defender = {
  id: 'fighter',
  label: 'Fighter (Champion)',
  ac: heavyAc,
  hp: (l) => hitPoints(l, 10),
  res: () => noSlots,
  // Second Wind: 1d10 + level hit points, once per short rest
  plays: [
    {
      name: 'Second Wind',
      lane: 'bonus',
      rounds: 1,
      pool: { id: 'second-wind', per: 'short', n: () => 1 },
      per: { defense: (c) => (5.5 + c.level) * EFF },
    },
  ],
};

const rageUses = (level: number) =>
  level >= 17 ? 6 : level >= 12 ? 5 : level >= 6 ? 4 : level >= 3 ? 3 : 2;
export const BARBARIAN_DEFENDER: Defender = {
  id: 'barbarian',
  label: 'Barbarian (Bear Totem)',
  ac: (l) => 10 + 2 + conMod(l) + 2,
  hp: (l) => hitPoints(l, 12),
  res: () => noSlots,
  // Rage: resistance to every damage type but psychic (about 90% of what a monster deals) for the fight, as many fights a day as it has uses
  plays: [
    {
      name: 'Rage',
      lane: 'bonus',
      rounds: 3,
      pool: { id: 'rage', per: 'long', n: rageUses },
      per: { defense: (c) => 0.5 * 0.9 * incoming(c, c.selfAc) },
    },
  ],
};

/** Half-caster slots (Paladin), slot levels 1-5. */
const HALF_SLOTS: Record<number, number[]> = {
  2: [2],
  5: [4, 2],
  8: [4, 3],
  11: [4, 3, 3],
  15: [4, 3, 3, 2],
  18: [4, 3, 3, 3, 1],
};
export const PALADIN_DEFENDER: Defender = {
  id: 'paladin',
  label: 'Paladin (Devotion)',
  ac: heavyAc,
  hp: (l) => hitPoints(l, 10),
  res: (l) => ({ kind: 'slots', slots: HALF_SLOTS[l] ?? [] }),
  plays: [
    // Lay on Hands: a pool of five times the level, spent a sixth a fight on itself
    {
      name: 'Lay on Hands',
      lane: 'action',
      rounds: 1,
      pool: { id: 'loh', per: 'long', n: () => 6 },
      per: { defense: (c) => ((5 * c.level) / 6) * EFF },
    },
    // Shield of Faith: +2 AC for the fight (concentration)
    {
      name: 'Shield of Faith',
      lane: 'bonus',
      slot: 1,
      rounds: 3,
      conc: true,
      per: { defense: (c) => incoming(c, c.selfAc) - incoming(c, c.selfAc + 2) },
    },
  ],
};

export const DEFENDERS = [FIGHTER_DEFENDER, BARBARIAN_DEFENDER, PALADIN_DEFENDER];

export function evaluateDefender(d: Defender, s: Scenario): Durability {
  return durabilityOf(d.ac(s.level), d.hp(s.level), d.plays, d.res(s.level), s);
}

/** Monk (Open Hand): unarmored (10 + Dexterity + Wisdom +2), Patient Defense for a ki point a round, Deflect Missiles against the ranged share of attacks. */
export const MONK_DEFENDER: Defender = {
  id: 'monk',
  label: 'Monk (Open Hand)',
  ac: (l) => 10 + mainModAt(l) + 2,
  hp: (l) => hitPoints(l, 8),
  res: () => noSlots,
  plays: [
    // Patient Defense: attacks against you have disadvantage until your next turn (1 ki a round, a ki point per level each short-rest window)
    {
      name: 'Patient Defense',
      lane: 'bonus',
      from: 2,
      rounds: 1,
      pool: { id: 'ki', per: 'short', n: (l) => l },
      per: { defense: (c) => incoming(c, c.selfAc) * (1 - enemyHitChance(c, c.selfAc)) },
    },
    // Deflect Missiles: a reaction against the third of attacks that are ranged, 1d10 + Dexterity + level
    {
      name: 'Deflect Missiles',
      lane: 'reaction',
      from: 3,
      rounds: 1,
      per: {
        defense: (c) =>
          (1 / 3) *
          Math.min(1, hitsTaken(c, c.selfAc)) *
          Math.min(5.5 + c.mod + c.level, c.enemy.per / ENEMY_ATTACKS),
      },
    },
  ],
};
