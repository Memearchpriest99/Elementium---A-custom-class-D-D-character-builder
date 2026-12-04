import { ENEMY_ATTACKS, FRONT_SHARE, enemyHitChance, hitsTaken, type PCtx } from './party';

/**
 * Small damage-equivalent helpers over `PCtx` that several sim files share (the context types stay in `party.ts`).
 * Each name says what it computes; `damagePerAttack` and `damagePerHit` differ on purpose (see their notes).
 */

/** Damage of one enemy attack roll, averaged over hits AND misses (the enemy's per-round damage over its attacks per round). */
export const damagePerAttack = (c: PCtx) => c.enemy.per / ENEMY_ATTACKS;
/** Damage of one enemy attack that HITS (`damagePerAttack` divided by the hit chance): what a Ward's flat reduction can cut. */
export const damagePerHit = (c: PCtx) => c.enemy.per / ENEMY_ATTACKS / c.enemy.hit;
/** Damage-equivalent of one enemy's attacks having disadvantage for a round: one creature, all its attacks. */
export const disadvantage = (c: PCtx) => c.enemy.per * (1 - c.enemy.hit);
/** Damage one creature's attacks on you would deal in a round, less what disadvantage on them removes. */
export const disadvantageOnYou = (c: PCtx) => {
  const h = enemyHitChance(c, c.selfAc);
  return ENEMY_ATTACKS * FRONT_SHARE * (h - h * h) * damagePerHit(c);
};
/** Damage one Elemental Ward turns away: 4.5 + the main modifier + the level + half the proficiency bonus. */
export const wardOf = (c: PCtx) => 4.5 + c.mod + c.level + 0.5 * c.prof;
/** Chance (at most 1) that an attack lands on the character in a round, i.e. that a reaction has something to trigger on. */
export const hitOnYouChance = (c: PCtx) => Math.min(1, hitsTaken(c, c.selfAc));
/** An Elemental Ward as support for an ally: it cuts one hit, so it is capped by `damagePerHit`. */
export const wardSupport = (c: PCtx) => Math.min(wardOf(c), damagePerHit(c));
/** An Elemental Ward as the character's own defense: when attacked, it cuts at most one attack's average damage. */
export const wardDefense = (c: PCtx) => hitOnYouChance(c) * Math.min(wardOf(c), damagePerAttack(c));
