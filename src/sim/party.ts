import { fighter } from './martial';
import { attackOdds, clamp, failChance } from './math';
import { itemBonus, mainModAt, profAt, targetAt, type Scenario } from './scenario';

/**
 * The party and the enemy that healing and support are measured against. Damage is dealt to the benchmark monster of
 * `scenario.ts`; support and healing need a party to help and an enemy that hurts it, so this adds both.
 *
 * Units, so the three axes can be read side by side:
 *  - damage: points of damage dealt;
 *  - heal: hit points restored (times `HEAL_EFFICIENCY`, because some healing is wasted on a creature that is not hurt enough);
 *  - support: damage-equivalent. Extra damage the party deals because of a buff counts 1:1, and damage the enemy would
 *    have dealt but does not (control, mitigation) also counts 1:1.
 */
export const ALLIES = 3;
export const HEAL_EFFICIENCY = 0.8;
/** With several enemies, each is a lesser creature: it deals this share of a single CR-equal monster's damage. */
export const ENEMY_GROUP_SCALE = 0.6;
/** Typical multiattack: one attack roll is this share of an enemy's damage per round. */
export const ENEMY_ATTACKS = 2;

/** DMG "monster statistics by challenge rating" (CR about equal to the level): midpoint damage per round, hit points, attack bonus, save DC. */
const ENEMY: Record<number, { dpr: number; hp: number; atk: number; dc: number }> = {
  2: { dpr: 17.5, hp: 93, atk: 3, dc: 13 },
  5: { dpr: 35.5, hp: 138, atk: 6, dc: 15 },
  8: { dpr: 53.5, hp: 183, atk: 7, dc: 16 },
  11: { dpr: 71.5, hp: 228, atk: 8, dc: 17 },
  15: { dpr: 95.5, hp: 288, atk: 8, dc: 18 },
  18: { dpr: 113.5, hp: 333, atk: 10, dc: 19 },
};

/**
 * What-if (default 'fighters': the yardstick party, so every report is unchanged). 'mixed' replaces the three Fighter allies with the average of one Fighter,
 * one Rogue, one Cleric and one Wizard (still three allies): only the attack-roll damage of each counts in `ally` (advantage, +to-hit and similar riders
 * help attack rolls only), so the Cleric and the Wizard are mostly save-based and contribute little; the Rogue is one big attack (sneak attack) whose crit
 * range advantage also widens. Assumed shares of a Fighter's damage that are attack rolls: Cleric `MIX.clericAttack`, Wizard `MIX.wizardAttack`.
 * Not modelled: a healer ally making our healing and temporary hit points redundant, and riders that help allies' saving throws.
 */
export const PARTY = { mix: 'fighters' as 'fighters' | 'mixed' };
export const MIX = { clericAttack: 0.35, wizardAttack: 0.15 };

export interface PCtx {
  level: number;
  prof: number;
  /** spellcasting (or main) ability modifier */
  mod: number;
  dc: number;
  atk: number;
  /** enemy creatures an area effect can reach */
  T: number;
  tgt: { ac: number; saveBonus: number };
  /** chance an enemy fails a save against `dc` */
  pFail: number;
  allies: number;
  /** the party's martial baseline: a Fighter of the same level */
  ally: { dpr: number; attacks: number; hit: number; perAttack: number };
  enemy: { per: number; total: number; hit: number; hp: number; dc: number; atk: number };
  /** the character's own armor class, set by the durability model (0 elsewhere) */
  selfAc: number;
  /** how much more damage an ally deals with advantage than without (fraction) */
  advGain: number;
}

export function partyCtx(s: Scenario, mod: number): PCtx {
  const { level } = s;
  const prof = profAt(level);
  const tgt = targetAt(level, s.acOffset);
  const e = ENEMY[level]!;
  const per = e.dpr * (s.targets > 1 ? ENEMY_GROUP_SCALE : 1);
  const partyAc = targetAt(level).ac;
  const allyDpr = fighter({ ...s, targets: 1 }).atWill;
  const attacks = level >= 11 ? 3 : level >= 5 ? 2 : 1;
  const crit = level >= 15 ? 18 : level >= 3 ? 19 : 20;
  const hit = attackOdds(prof + mainModAt(level) + itemBonus(s), tgt.ac, crit).pHit;
  let ally = { dpr: allyDpr, attacks, hit, perAttack: allyDpr / attacks };
  let advGain = (1 - (1 - hit) ** 2) / hit - 1;
  if (PARTY.mix === 'mixed') {
    // Rogue: one attack, d8 + modifier + sneak attack dice (half the level in d6, rounded up); advantage also widens its critical range, which doubles the sneak dice
    const { pHit, pCrit } = attackOdds(prof + mainModAt(level) + itemBonus(s), tgt.ac);
    const adv = attackOdds(prof + mainModAt(level) + itemBonus(s), tgt.ac, 20, true);
    const dice = 4.5 + Math.ceil(level / 2) * 3.5,
      flat = mainModAt(level);
    const rogue = pHit * (dice + flat) + pCrit * dice,
      rogueAdv = adv.pHit * (dice + flat) + adv.pCrit * dice;
    const fighterGain = advGain;
    const dprs = [allyDpr, rogue, MIX.clericAttack * allyDpr, MIX.wizardAttack * allyDpr];
    const gains = [fighterGain, rogueAdv / rogue - 1, fighterGain, fighterGain];
    const dpr = dprs.reduce((a, b) => a + b, 0) / 4;
    const meanAttacks = (attacks + 3) / 4;
    ally = { dpr, attacks: meanAttacks, hit, perAttack: dpr / meanAttacks };
    advGain = dprs.reduce((a, d, i) => a + d * gains[i]!, 0) / dprs.reduce((a, b) => a + b, 0);
  }
  return {
    level,
    prof,
    mod,
    dc: 8 + prof + mod + itemBonus(s),
    atk: prof + mod + itemBonus(s),
    T: s.targets,
    tgt,
    pFail: failChance(8 + prof + mod + itemBonus(s), tgt.saveBonus),
    allies: ALLIES,
    ally,
    enemy: {
      per,
      total: per * s.targets,
      hit: clamp((21 + e.atk - partyAc) / 20, 0.05, 0.95),
      hp: e.hp,
      dc: e.dc,
      atk: e.atk,
    },
    selfAc: 0,
    advGain,
  };
}

/**
 * Durability: the character stands in the front line, so it takes this share of what the enemies deal each round. The enemy's
 * damage per round (DMG) is what it deals if every attack hits; armor class decides how many do.
 */
export const FRONT_SHARE = 0.5;
export const enemyHitChance = (c: PCtx, ac: number) =>
  clamp((21 + c.enemy.atk - ac) / 20, 0.05, 0.95);
/** Expected damage per round the character takes before any of its own mitigation. */
export const incoming = (c: PCtx, ac: number) =>
  FRONT_SHARE * c.enemy.total * enemyHitChance(c, ac);
/** Expected enemy hits per round on the character. */
export const hitsTaken = (c: PCtx, ac: number) =>
  FRONT_SHARE * ENEMY_ATTACKS * c.T * enemyHitChance(c, ac);

/** Sum of p^k for k = 1..rounds: the expected number of rounds an effect lasts when each repeat save fails with chance p. */
export const cover = (p: number, rounds: number) =>
  Array.from({ length: rounds }, (_, k) => p ** (k + 1)).reduce((a, b) => a + b, 0);

/** Damage-equivalent per round of a +`bonus` to the attack rolls of `n` allies. */
export const toHitBuff = (c: PCtx, bonus: number, n = c.allies) =>
  n * c.ally.dpr * (bonus / 20 / c.ally.hit);

/** Share of an enemy's damage removed by giving its attacks disadvantage. */
export const disadvantageCut = (c: PCtx) => 1 - c.enemy.hit;
