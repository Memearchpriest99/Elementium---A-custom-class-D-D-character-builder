import { SLOTS } from './casters';
import { AXES, evaluate, type Axis, type Extras, type Play } from './engine';
import {
  ENEMY_ATTACKS,
  HEAL_EFFICIENCY as EFF,
  cover,
  partyCtx,
  toHitBuff,
  type PCtx,
} from './party';
import { attackDamage, attackOdds, saveDamage } from './math';
import { mainModAt, type ClassResult, type Scenario } from './scenario';

/**
 * Bard, cleric and druid, two builds each, as play libraries (2014 PHB). Each is a full caster: the same slot table as the
 * Sorcerer and Wizard, Charisma or Wisdom as the main ability. "Unoptimised": the obvious spells for the role, no feats,
 * no multiclassing, no magic items. Every axis assumes the day's slots (75%) go to that role.
 *
 * Value conventions are in `party.ts`. Concentration spells are worth three rounds (one fight); a concentration effect that
 * lets the target repeat its save each turn is worth `cover(pFail, 3)` rounds.
 */
export interface SupportBuild {
  id: string;
  label: string;
  plays: Play[];
  extras?: Extras;
  recovery?: (level: number) => number;
}

const d = (n: number, sides: number) => (n * (sides + 1)) / 2;
const cantripDice = (level: number) => (level >= 17 ? 4 : level >= 11 ? 3 : level >= 5 ? 2 : 1);

// -- shared pieces ------------------------------------------------------------------------------------------------

/** Expected damage of a save-for-half effect on every enemy it reaches. */
const area = (c: PCtx, avg: number) => c.T * saveDamage(avg, c.pFail, true);

/** An enemy held, charmed or banished: the damage it does not deal plus the extra damage allies deal to a helpless target. */
export const removed = (c: PCtx, creatures: number, allyGain = true) =>
  (creatures * c.enemy.per * cover(c.pFail, 3) +
    (allyGain ? c.allies * c.ally.dpr * (c.advGain + 0.15) * cover(c.pFail, 3) : 0)) /
  3;

export const holdPerson = (from: number, slotLevel: number, name = 'Hold Person'): Play => ({
  name,
  lane: 'action',
  slot: slotLevel,
  from,
  rounds: 3,
  conc: true,
  per: { support: (c) => removed(c, 1) },
});
const fairyFire: Play = {
  name: 'Faerie Fire',
  lane: 'action',
  slot: 1,
  rounds: 3,
  conc: true,
  per: { support: (c) => c.allies * c.ally.dpr * c.advGain * c.pFail },
};
export const entangle: Play = {
  name: 'Entangle',
  lane: 'action',
  slot: 1,
  rounds: 3,
  conc: true,
  per: {
    support: (c) =>
      (c.T * c.enemy.per * (1 - c.enemy.hit) * cover(c.pFail, 3) +
        c.allies * c.ally.dpr * c.advGain * cover(c.pFail, 3)) /
      3,
  },
};
const bless: Play = {
  name: 'Bless',
  lane: 'action',
  slot: 1,
  rounds: 3,
  conc: true,
  per: { support: (c) => toHitBuff(c, 2.5) },
};

/** The healing spells, with the extra healing a Life cleric adds (Disciple of Life: 2 + the spell's level per creature healed). */
const healing = (dol: (slot: number) => number, maxDice = false, mass = true): Play[] => {
  const dice = (n: number, sides: number) => (maxDice ? n * sides : d(n, sides));
  return [
    {
      name: 'Cure Wounds',
      lane: 'action',
      slot: 1,
      rounds: 1,
      per: { heal: (c, s) => (dice(s, 8) + c.mod + dol(s)) * EFF },
    },
    {
      name: 'Healing Word',
      lane: 'bonus',
      slot: 1,
      rounds: 1,
      per: { heal: (c, s) => (dice(s, 4) + c.mod + dol(s)) * EFF },
    },
    ...(mass
      ? [
          {
            name: 'Mass Healing Word',
            lane: 'bonus',
            slot: 3,
            rounds: 1,
            per: {
              heal: (c: PCtx, s: number) => c.allies * (dice(s - 2, 4) + c.mod + dol(s)) * EFF,
            },
          } as Play,
          {
            name: 'Mass Cure Wounds',
            lane: 'action',
            slot: 5,
            rounds: 1,
            per: {
              heal: (c: PCtx, s: number) => c.allies * (dice(s - 2, 8) + c.mod + dol(s)) * EFF,
            },
          } as Play,
        ]
      : []),
  ];
};
const healSpell = (dol: (slot: number) => number): Play => ({
  name: 'Heal',
  lane: 'action',
  slot: 6,
  rounds: 1,
  per: { heal: (_c, s) => (70 + 10 * (s - 6) + dol(s)) * EFF },
});

const spiritGuardians: Play = {
  name: 'Spirit Guardians',
  lane: 'action',
  slot: 3,
  rounds: 3,
  conc: true,
  per: { damage: (c, s) => area(c, d(3 + (s - 3), 8)) },
};
const spiritualWeapon: Play = {
  name: 'Spiritual Weapon',
  lane: 'bonus',
  slot: 2,
  rounds: 3,
  laneRounds: 3,
  per: {
    damage: (c, s) =>
      attackDamage({ dice: d(1 + Math.floor((s - 2) / 2), 8), flat: c.mod }, c.atk, c.tgt.ac),
  },
};

// -- Cleric -------------------------------------------------------------------------------------------------------

const clericWis = (level: number) => mainModAt(level);
const channel = (id: string) => ({
  id,
  per: 'short' as const,
  n: (level: number) => (level >= 18 ? 3 : level >= 6 ? 2 : 1),
});

const sacredFlame = (potent: boolean): Play => ({
  name: 'Sacred Flame',
  lane: 'action',
  rounds: 1,
  per: {
    damage: (c) => c.pFail * (cantripDice(c.level) * 4.5 + (potent && c.level >= 8 ? c.mod : 0)),
  },
});
const guidingBolt: Play = {
  name: 'Guiding Bolt',
  lane: 'action',
  slot: 1,
  rounds: 1,
  per: {
    damage: (c, s) => attackDamage({ dice: d(3 + s, 6) }, c.atk, c.tgt.ac),
    // the next attack against the target has advantage: one ally attack gains advGain
    support: (c) => attackOdds(c.atk, c.tgt.ac).pHit * c.ally.perAttack * c.advGain,
  },
};

export const CLERIC_LIFE: SupportBuild = {
  id: 'cleric-life',
  label: 'Cleric (Life)',
  plays: [
    sacredFlame(false),
    guidingBolt,
    spiritGuardians,
    spiritualWeapon,
    {
      name: 'Flame Strike',
      lane: 'action',
      slot: 5,
      rounds: 1,
      per: { damage: (c, s) => area(c, 28 + d(s - 5, 6)) },
    },
    ...healing((s) => 2 + s, false),
    healSpell((s) => 2 + s),
    {
      name: 'Aura of Vitality',
      lane: 'bonus',
      slot: 3,
      rounds: 3,
      laneRounds: 3,
      conc: true,
      per: { heal: () => 7 * EFF },
    },
    {
      name: 'Preserve Life',
      lane: 'action',
      rounds: 1,
      pool: channel('channel-divinity'),
      per: { heal: (c) => 5 * c.level * EFF },
    },
    bless,
    holdPerson(2, 2),
    {
      name: 'Banishment',
      lane: 'action',
      slot: 4,
      from: 7,
      rounds: 3,
      conc: true,
      per: { support: (c) => removed(c, 1, false) },
    },
  ],
};

export const CLERIC_LIGHT: SupportBuild = {
  id: 'cleric-light',
  label: 'Cleric (Light)',
  plays: [
    sacredFlame(true),
    guidingBolt,
    spiritGuardians,
    spiritualWeapon,
    {
      name: 'Fireball',
      lane: 'action',
      slot: 3,
      rounds: 1,
      per: { damage: (c, s) => area(c, d(5 + s, 6)) },
    },
    {
      name: 'Flame Strike',
      lane: 'action',
      slot: 5,
      rounds: 1,
      per: { damage: (c, s) => area(c, 28 + d(s - 5, 6)) },
    },
    {
      name: 'Radiance of the Dawn',
      lane: 'action',
      from: 6,
      rounds: 1,
      pool: channel('channel-divinity'),
      per: { damage: (c) => area(c, 11 + c.level) },
    },
    {
      name: 'Warding Flare',
      lane: 'reaction',
      rounds: 1,
      pool: { id: 'flare', per: 'long', n: (level) => clericWis(level) },
      per: { support: (c) => ((1 - c.enemy.hit) * c.enemy.per) / ENEMY_ATTACKS },
    },
    ...healing(() => 0, false),
    healSpell(() => 0),
    bless,
    fairyFire,
    holdPerson(2, 2),
    {
      name: 'Banishment',
      lane: 'action',
      slot: 4,
      from: 7,
      rounds: 3,
      conc: true,
      per: { support: (c) => removed(c, 1, false) },
    },
  ],
};

// -- Bard ---------------------------------------------------------------------------------------------------------

const inspirationDie = (level: number) =>
  level >= 15 ? 6.5 : level >= 10 ? 5.5 : level >= 5 ? 4.5 : 3.5;
/** Bardic Inspiration: Charisma modifier uses per long rest, per short rest from level 5 (spread over the windows). */
const inspiration = {
  id: 'inspiration',
  per: 'short' as const,
  n: (level: number) => (level >= 5 ? mainModAt(level) : mainModAt(level) / WINDOWS_PER_DAY),
};
const WINDOWS_PER_DAY = 3;

const viciousMockery: Play = {
  name: 'Vicious Mockery',
  lane: 'action',
  rounds: 1,
  per: {
    damage: (c) => c.pFail * cantripDice(c.level) * 2.5,
    support: (c) => (c.pFail * (1 - c.enemy.hit) * c.enemy.per) / ENEMY_ATTACKS,
  },
};
const bardInspire: Play = {
  name: 'Bardic Inspiration',
  lane: 'bonus',
  rounds: 1,
  pool: inspiration,
  per: { support: (c) => (inspirationDie(c.level) / 20) * (c.ally.perAttack / c.ally.hit) },
};
const bardSpells: Play[] = [
  {
    name: 'Hypnotic Pattern',
    lane: 'action',
    slot: 3,
    rounds: 3,
    conc: true,
    per: { support: (c) => removed(c, c.T) },
  },
  fairyFire,
  holdPerson(2, 2),
  holdPerson(5, 5, 'Hold Monster'),
  {
    name: 'Heroism',
    lane: 'action',
    slot: 1,
    rounds: 3,
    conc: true,
    per: { heal: (c) => c.mod * EFF },
  },
  {
    name: 'Dissonant Whispers',
    lane: 'action',
    slot: 1,
    rounds: 1,
    per: { damage: (c, s) => saveDamage(d(2 + s, 6), c.pFail, true) },
  },
  {
    name: 'Shatter',
    lane: 'action',
    slot: 2,
    rounds: 1,
    per: { damage: (c, s) => area(c, d(1 + s, 8)) },
  },
  ...healing(() => 0, false),
];
const songOfRest: Extras = {
  day: {
    heal: (c) =>
      2 * c.allies * (c.level >= 17 ? 6.5 : c.level >= 13 ? 5.5 : c.level >= 9 ? 4.5 : 3.5) * EFF,
  },
};

export const BARD_LORE: SupportBuild = {
  id: 'bard-lore',
  label: 'Bard (Lore)',
  extras: songOfRest,
  plays: [
    viciousMockery,
    bardInspire,
    ...bardSpells,
    {
      name: 'Cutting Words',
      lane: 'reaction',
      from: 3,
      rounds: 1,
      pool: inspiration,
      per: {
        support: (c) =>
          ((inspirationDie(c.level) / 20) * (c.enemy.per / ENEMY_ATTACKS)) / c.enemy.hit,
      },
    },
  ],
};

export const BARD_VALOR: SupportBuild = {
  id: 'bard-valor',
  label: 'Bard (Valor)',
  extras: songOfRest,
  plays: [
    viciousMockery,
    bardInspire,
    ...bardSpells,
    // rapier and Dexterity: a point below the casting modifier (the pre-generated build puts its ASIs into Charisma)
    {
      name: 'Rapier',
      lane: 'action',
      rounds: 1,
      per: {
        damage: (c) =>
          (c.level >= 6 ? 2 : 1) *
          attackDamage({ dice: 4.5, flat: c.mod - 1 }, c.prof + c.mod - 1, c.tgt.ac),
      },
    },
    {
      name: 'Combat Inspiration',
      lane: 'bonus',
      from: 3,
      rounds: 1,
      pool: inspiration,
      per: { support: (c) => inspirationDie(c.level) },
    },
  ],
};

// -- Druid --------------------------------------------------------------------------------------------------------

const produceFlame: Play = {
  name: 'Produce Flame',
  lane: 'action',
  rounds: 1,
  per: { damage: (c) => attackDamage({ dice: cantripDice(c.level) * 4.5 }, c.atk, c.tgt.ac) },
};
const druidSpells: Play[] = [
  {
    name: 'Moonbeam',
    lane: 'action',
    slot: 2,
    rounds: 3,
    conc: true,
    per: { damage: (c, s) => area(c, d(s, 10)) },
  },
  {
    name: 'Call Lightning',
    lane: 'action',
    slot: 3,
    rounds: 2,
    laneRounds: 3,
    conc: true,
    per: { damage: (c, s) => area(c, d(s, 10)) },
  },
  {
    // eight wolves (CR 1/4) at 3rd level, twice as many at 5th, three times at 7th, four times at 9th; they act from the next round
    name: 'Conjure Animals',
    lane: 'action',
    slot: 3,
    rounds: 2,
    conc: true,
    per: {
      damage: (c, s) =>
        8 *
        (s >= 9 ? 4 : s >= 7 ? 3 : s >= 5 ? 2 : 1) *
        7 *
        attackOdds(4, c.tgt.ac, 20, true).pHit *
        0.75,
    },
  },
  {
    name: 'Ice Storm',
    lane: 'action',
    slot: 4,
    rounds: 1,
    per: { damage: (c, s) => area(c, 23 + d(s - 4, 8)) },
  },
  {
    name: 'Insect Plague',
    lane: 'action',
    slot: 5,
    rounds: 3,
    conc: true,
    per: { damage: (c, s) => area(c, 22 + d(s - 5, 10)) },
  },
  entangle,
  {
    name: 'Confusion',
    lane: 'action',
    slot: 4,
    rounds: 3,
    conc: true,
    per: { support: (c) => (c.T * c.enemy.per * 0.6 * cover(c.pFail, 3)) / 3 },
  },
  {
    name: 'Polymorph',
    lane: 'action',
    slot: 4,
    rounds: 3,
    conc: true,
    per: { support: (c) => removed(c, 1, false) },
  },
  ...healing(() => 0, false),
  healSpell(() => 0),
];

export const DRUID_LAND: SupportBuild = {
  id: 'druid-land',
  label: 'Druid (Land)',
  recovery: (level) => Math.ceil(level / 2),
  plays: [produceFlame, ...druidSpells],
};

/** Combat Wild Shape: best beast of the allowed CR, damage per round if every attack hits, and its attack bonus. */
const BEAST: Record<number, { dpr: number; atk: number }> = {
  2: { dpr: 19.5, atk: 6 },
  5: { dpr: 19.5, atk: 6 },
  8: { dpr: 23.5, atk: 7 },
  11: { dpr: 26, atk: 7 },
  15: { dpr: 30, atk: 8 },
  18: { dpr: 34, atk: 8 },
};
export const DRUID_MOON: SupportBuild = {
  id: 'druid-moon',
  label: 'Druid (Moon)',
  plays: [
    produceFlame,
    ...druidSpells,
    // two uses per short rest cover an encounter each; while shaped the druid cannot cast, so the beast competes for the same action
    {
      name: 'Combat Wild Shape',
      lane: 'action',
      rounds: 1,
      per: { damage: (c) => BEAST[c.level]!.dpr * attackOdds(BEAST[c.level]!.atk, c.tgt.ac).pHit },
    },
  ],
};

/**
 * The Draconic Sorcerer's control side, for comparison with Fire's Callings (its damage side is the `sorcerer` model in casters.ts).
 * Web, Hold Person, Hypnotic Pattern, Banishment and Hold Monster, Charisma, no metamagic.
 */
export const SORCERER_SUPPORT: SupportBuild = {
  id: 'sorcerer-support',
  label: 'Sorcerer (Draconic), control spells',
  plays: [
    { ...entangle, name: 'Web', slot: 2 },
    holdPerson(2, 2),
    {
      name: 'Hypnotic Pattern',
      lane: 'action',
      slot: 3,
      rounds: 3,
      conc: true,
      per: { support: (c) => removed(c, c.T) },
    },
    {
      name: 'Banishment',
      lane: 'action',
      slot: 4,
      rounds: 3,
      conc: true,
      per: { support: (c) => removed(c, 1, false) },
    },
    holdPerson(5, 5, 'Hold Monster'),
  ],
};

export const SUPPORT_BUILDS: SupportBuild[] = [
  BARD_LORE,
  BARD_VALOR,
  CLERIC_LIFE,
  CLERIC_LIGHT,
  DRUID_LAND,
  DRUID_MOON,
];

export function evaluateBuild(b: SupportBuild, s: Scenario): Record<Axis, ClassResult> {
  const c = partyCtx(s, mainModAt(s.level));
  return evaluate(
    b.plays,
    { kind: 'slots', slots: SLOTS[s.level] ?? [], recovery: b.recovery?.(s.level) },
    c,
    b.extras,
  );
}

export { AXES };
