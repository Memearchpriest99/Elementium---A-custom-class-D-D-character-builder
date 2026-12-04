import { elementium, factsOf, takenAt, type ElBuild } from './elementium';
import { evaluate, type Axis, type Play } from './engine';
import { ENEMY_ATTACKS, HEAL_EFFICIENCY as EFF, partyCtx, type PCtx } from './party';
import { wardSupport } from './primitives';
import { attackOdds } from './math';
import { mainModAt, type ClassResult, type Scenario } from './scenario';

/**
 * Elementium Water, as healing and support plays, priced in chi like the casters' spells are priced in slots. The damage axis is
 * the Elementium damage model (`elementium.ts`) unchanged (plus Shatter for Ice), so the three axes of a Water Master sit in the
 * same table as the bards, clerics and druids. Plays come from the nodes the build has taken at the level, so a tree path decides
 * what Water can do. The numbers below restate the text of the Water nodes and the Water Calling in the data.
 */
export const WATER = {
  /** Mend (inner diamond): dice of healing by level (plus the main modifier). */
  mendDice: (level: number) => 1 + (level >= 9 ? 1 : 0) + (level >= 17 ? 1 : 0),
  /** Restoration (Healing clump exit): d8s each for three creatures (plus the main modifier). */
  restorationDice: (level: number) =>
    2 + (level >= 11 ? 1 : 0) + (level >= 15 ? 1 : 0) + (level >= 19 ? 1 : 0),
  /** Healing Blast: d6s healed to each creature in the area. */
  blastDice: (level: number) => (level >= 17 ? 4 : level >= 11 ? 3 : 2),
  /** Allies standing in a Healing Blast's 5-foot-radius area (a Blast is smaller than a party). */
  blastAllies: 2,
  /** Mending Bolt heals the proficiency bonus plus the main modifier (once per turn, an ally at or below half hit points). */
  mendingBolt: (c: PCtx) => c.prof + c.mod,
  /** Lifespring Bolts heals this share of the damage a bolt deals (once per turn). */
  lifespringShare: 1,
  /** Wellspring (Elemental Body): hit points each ally within 30 feet regains per turn. */
  wellspring: (c: PCtx) => c.prof + c.mod,
  /** Deep Freeze Bolts: uses per short rest (it used to be free every turn). */
  deepFreezeUses: 1,
};

export function waterPlays(has: (id: string) => boolean, level: number): Play[] {
  const plays: Play[] = [];
  const uses = level >= 11 ? 4 : level >= 5 ? 3 : 1;

  // healing
  if (has('inner-r3-08'))
    plays.push({
      name: 'Mend',
      lane: 'bonus',
      chi: 1,
      rounds: 1,
      per: { heal: (c) => (4.5 * WATER.mendDice(c.level) + c.mod) * EFF },
    });
  if (has('outer-water-healing-g')) {
    plays.push({
      name: 'Restoration',
      lane: 'action',
      chi: 3,
      rounds: 1,
      per: { heal: (c) => c.allies * (4.5 * WATER.restorationDice(c.level) + c.mod) * EFF },
    });
  }
  if (has('outer-water-healing-f')) {
    plays.push({
      name: 'Healing Blast',
      lane: 'action',
      from: 5,
      chi: 1,
      rounds: 1,
      per: { heal: (c) => WATER.blastAllies * 3.5 * WATER.blastDice(c.level) * EFF },
    });
  }
  const mending = has('outer-water-healing-c'),
    spring = has('element-water-wave-1');
  if (mending || spring) {
    plays.push({
      name: 'Healing bolts',
      lane: 'action',
      rounds: 1,
      per: {
        heal: (c) => {
          const p = attackOdds(c.atk, c.tgt.ac).pHit;
          const anyHit = 1 - (1 - p) ** uses;
          return (
            ((mending ? WATER.mendingBolt(c) * 0.5 * anyHit : 0) +
              (spring ? WATER.lifespringShare * 4.5 * p : 0)) *
            EFF
          );
        },
      },
    });
  }
  if (has('element-water-wave-8') && level >= 14) {
    plays.push({
      name: 'Wellspring',
      lane: 'bonus',
      from: 14,
      chi: 5,
      rounds: 3,
      pool: { id: 'body', per: 'encounter', n: () => 1 },
      per: { heal: (c) => c.allies * WATER.wellspring(c) * EFF },
    });
  }

  // control and mitigation
  if (has('element-water-wave-0')) {
    plays.push({
      name: 'Deep Freeze Bolts',
      lane: 'action',
      rounds: 1,
      pool: { id: 'deep-freeze', per: 'short', n: () => WATER.deepFreezeUses },
      per: {
        support: (c) => {
          const p = attackOdds(c.atk, c.tgt.ac).pHit;
          const two = 1 - (1 - p) ** uses - uses * p * (1 - p) ** (uses - 1);
          return (
            two * c.pFail * (c.enemy.per * (1 - c.enemy.hit) + c.allies * c.ally.dpr * c.advGain)
          );
        },
      },
    });
  }
  if (has('element-water-wave-3')) {
    plays.push({
      name: 'Maelstrom',
      lane: 'action',
      chi: 5,
      pool: { id: 'maelstrom', per: 'long', n: () => 1 },
      rounds: 2,
      per: {
        support: (c) =>
          c.T * c.pFail * c.enemy.per * (1 - c.enemy.hit) +
          c.allies * c.ally.dpr * c.advGain * c.pFail,
      },
    });
  }
  plays.push({
    name: 'Elemental Ward',
    lane: 'reaction',
    from: 2,
    chi: 1,
    rounds: 1,
    per: { support: (c) => wardSupport(c) },
  });
  return plays;
}

// ---------------------------------------------------------------------------------------------------------------
// The Water Calling: Ice (Rime and Shatter) and Blood (moving creatures by their blood).

export type WaterCalling = 'ice' | 'blood' | null;

/** Assumed share of an enemy's damage removed when you move it where you want it (it wastes its movement and cannot reach its targets). */
export const MOVE_CUT = 0.5;
/** Imprints (level 10) add about this much to the Calling's value. */
export const IMPRINT_GAIN = 1.15;
/** Ice knobs: does the first Rime in each fight cost no chi, and how many of a Frozen creature's attack rolls have disadvantage. */
export const ICE = { freeFirst: true, frozenAttacks: 1 };
/** Shatter: damage per counter (1d4 cold). */
export const SHATTER_DIE = 2.5;
/** Moving an ally prevents or enables about this share of one enemy attack (it may be followed, or the move may set up an attack). */
export const ALLY_MOVE = 0.3;

/** Hoarfrost counters: the most a creature can hold is the proficiency bonus (plus one from the level 7 Deepening). */
export const iceCap = (c: PCtx) => c.prof + (c.level >= 7 ? 1 : 0);

/**
 * Rime (bonus action, 1 chi): bolts and Blasts that damage the marked creature add a Hoarfrost counter. At the cap it is Frozen
 * (speed 0, disadvantage on its attacks until the end of its next turn), and Shatter spends the counters for 1d4 cold damage each.
 * Counters grow by the expected hits per round; a creature is Frozen on an enemy turn in proportion to how close it is to the cap.
 */
export function iceModel(c: PCtx) {
  const uses = c.level >= 11 ? 4 : c.level >= 5 ? 3 : 1;
  const hits = uses * attackOdds(c.atk, c.tgt.ac).pHit;
  const cap = iceCap(c);
  // enemy turns after our rounds 1, 2 and 3
  const frozen = [1, 2, 3].map((r) => Math.min(1, (r * hits) / cap) ** 3);
  const coverage = frozen.reduce((a, b) => a + b, 0);
  const counters = Math.min(cap, 2 * hits);
  const shatter = SHATTER_DIE * counters * (1 + 0.5 * (c.T - 1));
  return { coverage, shatter };
}

export function callingPlays(kind: WaterCalling): Play[] {
  const gain = (c: PCtx) => (c.level >= 10 ? IMPRINT_GAIN : 1);
  if (kind === 'ice') {
    const per = {
      // Frozen: disadvantage on its next attack roll(s), so that many attacks of its round
      support: (c: PCtx) =>
        (iceModel(c).coverage *
          ((c.enemy.per * ICE.frozenAttacks) / ENEMY_ATTACKS) *
          (1 - c.enemy.hit) *
          gain(c)) /
        3,
      damage: (c: PCtx) => iceModel(c).shatter / 3,
    };
    const rime = { name: 'Rime', lane: 'bonus' as const, from: 3, rounds: 3, conc: true, per }; // one marked creature at a time
    return ICE.freeFirst
      ? [
          {
            ...rime,
            name: 'Rime (first use)',
            pool: { id: 'rime', per: 'encounter' as const, n: () => 1 },
          },
          { ...rime, chi: 1 },
        ]
      : [{ ...rime, chi: 1 }];
  }
  if (kind === 'blood') {
    const allyMove = (c: PCtx) => ALLY_MOVE * (c.enemy.per / ENEMY_ATTACKS);
    return [
      // the first use in each fight is free; later uses cost 2 chi
      {
        name: 'Crimson Strings (first use)',
        lane: 'action',
        from: 3,
        pool: { id: 'strings', per: 'encounter', n: () => 1 },
        rounds: 1,
        per: { support: (c) => c.pFail * c.enemy.per * MOVE_CUT * gain(c) },
      },
      {
        name: 'Crimson Strings',
        lane: 'action',
        from: 3,
        chi: 2,
        rounds: 1,
        per: { support: (c) => c.pFail * c.enemy.per * MOVE_CUT * gain(c) },
      },
      {
        name: 'Strings on an ally',
        lane: 'bonus',
        from: 7,
        chi: 1,
        rounds: 1,
        per: { support: (c) => allyMove(c) * gain(c) },
      },
      {
        name: 'Blood Blast',
        lane: 'action',
        from: 5,
        chi: 2,
        rounds: 1,
        per: { support: (c) => c.T * c.pFail * c.enemy.per * 0.25 },
      },
      {
        name: 'Tether bolt',
        lane: 'action',
        from: 3,
        chi: 1,
        rounds: 1,
        per: { support: (c) => attackOdds(c.atk, c.tgt.ac).pHit * c.enemy.per * 0.2 },
      },
      {
        name: 'Ward and move',
        lane: 'reaction',
        from: 3,
        chi: 2,
        rounds: 1,
        per: { support: (c) => wardSupport(c) + allyMove(c) },
      },
    ];
  }
  return [];
}

export function evaluateWater(
  b: ElBuild,
  s: Scenario,
  calling: WaterCalling = null,
): Record<Axis, ClassResult> {
  const taken = new Set(takenAt(b, s.level));
  const c = partyCtx(s, mainModAt(s.level));
  const extra = callingPlays(calling);
  const engine = evaluate(
    [...waterPlays((id) => taken.has(id), s.level), ...extra],
    { kind: 'chi', max: factsOf(b, s).chiMax },
    c,
  );
  const base = elementium(b)(s);
  if (calling !== 'ice') return { ...engine, damage: base };
  // Shatter's damage on top of the bolts (the engine's damage axis holds only Rime here)
  const shatter = engine.damage;
  return {
    ...engine,
    damage: {
      burst: base.burst,
      nova: base.nova + shatter.nova,
      sustained: base.sustained + shatter.sustained,
      atWill: base.atWill,
    },
  };
}
