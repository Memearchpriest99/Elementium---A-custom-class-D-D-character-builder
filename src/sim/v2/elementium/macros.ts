/**
 * Expression macros for the Elementium compiler. A macro `$NAME` expands to a plain v2 expression over the documented
 * variables (docs/sim-v2.md), so every compiled `per` stays a string the generic engine evaluates; nothing here is
 * Elementium-specific at run time. The formulas are the ones the legacy models used (`src/sim/primitives.ts`, `party.ts`,
 * `elementium/model.ts`), translated: each line says which.
 *
 * Constant macros are fixed; `BATK`, `CRITMIN` and `HITB` come from the character (bolt attack bonus and critical
 * range) and are filled in by `macrosFor`.
 */
export interface MacroCtx {
  /** bolt attack bonus: proficiency + main modifier + tree bonuses */
  boltAtk: number;
  /** lowest d20 that is a critical hit for bolts */
  critMin: number;
  /** share of incoming damage of a type the character's elements deal (`types.ts`) */
  match: number;
}

export const MACROS: Record<string, string> = {
  // -- bolts (`attacks` = bolts per Action: 1, 3, 4; `hit`, `crit`, `strike` come from the chassis weapon)
  /** chance at least one bolt of an Action hits (the "first bolt that hits each turn" riders) */
  P1: '(1 - (1 - hit) ^ attacks)',
  /** expected number of hits in one Action */
  HITS: '(attacks * hit)',
  /** a hit's critical multiplier on dice */
  MULT: '(1 + crit / hit)',
  /** chance of at least two hits in one Action */
  P2: '(1 - (1 - hit) ^ attacks - attacks * hit * (1 - hit) ^ (attacks - 1))',
  /** chance of at least three hits (0 below three bolts) */
  P3: 'if(attacks >= 3, 1 - (1 - hit) ^ attacks - attacks * hit * (1 - hit) ^ (attacks - 1) - attacks * (attacks - 1) / 2 * hit ^ 2 * (1 - hit) ^ (attacks - 2), 0)',
  // -- the enemy
  E: 'enemyDpr',
  /** damage of one enemy attack roll averaged over hits and misses (primitives.damagePerAttack) */
  DPA: '(enemyDpr / 2)',
  /** damage of one enemy attack that hits (primitives.damagePerHit) */
  DPH: '(enemyDpr / 2 / enemyHit)',
  /** an enemy attack lands on the character in a round (primitives.hitOnYouChance) */
  HOY: 'min(1, hitsTaken)',
  /** one creature's attacks have disadvantage for a round (primitives.disadvantage) */
  DIS: '(enemyDpr * (1 - enemyHit))',
  /** one attack roll of a creature has disadvantage (spirit oneRoll) */
  ONE: '(enemyDpr / 2 * (1 - enemyHit))',
  /** a creature's attacks on the character have disadvantage for a round (primitives.disadvantageOnYou) */
  DISYOU: '((enemyHit - enemyHit ^ 2) * enemyDpr / 2 / enemyHit)',
  /** every ally has advantage on its attacks for a round (damage-equivalent) */
  ADV: '(allies * allyDpr * advGain)',
  /** blinded or helpless for a round: its attacks have disadvantage, attacks against it advantage */
  BLINDED: '(enemyDpr * (1 - enemyHit) + allies * allyDpr * advGain)',
  /** restrained for a round (spirit `restrained`: 0.75 of the ally share) */
  RESTRAINED: '(enemyDpr * (1 - enemyHit) + 0.75 * allies * allyDpr * advGain)',
  // -- saves and areas
  /** a failed-save-or-half effect: damage factor */
  SD: '(pFail + 0.5 * (1 - pFail))',
  T2: 'min(T, 2)',
  T3: 'min(T, 3)',
  /** healing is counted at 0.8 (wasted overheal) */
  EFF: '0.8',
  /** the Elemental Ward reduction: 1d8 + main modifier + level + half the proficiency bonus (the matching-type bonus half the time) */
  WARD: '(4.5 + mod + level + $MATCH * prof)',
  /** a Ward cuts at most one hit: for an ally (support), times the chance an ally is hit that round (3 of 4 attacks go to allies, two attacks) */
  WARDS: '((1 - (1 - 0.75 * enemyHit) ^ 2) * min(4.5 + mod + level + $MATCH * prof, enemyDpr / 2))',
  /** a Ward cuts at most one attack: for the character (survivability) */
  WARDF: 'min(1, hitsTaken) * min(4.5 + mod + level + $MATCH * prof, enemyDpr / 2)',
  // -- the character (filled in by macrosFor)
  BATK: '0',
  CRITMIN: '20',
  HITB: '0',
  MATCH: '0.5',
  /** chance a Redirect roll (d20 + prof + mod) equals or beats an enemy attack roll (d20 + enemyAtk): P(d20 - d20 >= k) */
  RDA: '(if(clamp(enemyAtk - prof - mod, -19, 20) >= 1, (20 - clamp(enemyAtk - prof - mod, -19, 20)) * (21 - clamp(enemyAtk - prof - mod, -19, 20)) / 800, 1 - (19 + clamp(enemyAtk - prof - mod, -19, 20)) * (20 + clamp(enemyAtk - prof - mod, -19, 20)) / 800))',
  /** the same against a save DC (d20 + prof + mod >= DC) */
  RDS: 'clamp((21 + prof + mod - enemyDc) / 20, 0, 1)',
};

/** Hit chance of one attack at `bonus` against the benchmark AC, as an expression (a natural 20 always hits). */
export const hitExpr = (bonus: string) => `clamp((21 + ${bonus} - tgtAc) / 20, 0.05, 0.95)`;

export function macrosFor(m: MacroCtx): Record<string, string> {
  return {
    ...MACROS,
    BATK: String(m.boltAtk),
    CRITMIN: String(m.critMin),
    HITB: hitExpr(String(m.boltAtk)),
    MATCH: m.match.toFixed(3),
  };
}

/** Expands every `$NAME` (macros may use other macros). Unknown names throw. */
export function expand(src: string, table: Record<string, string>): string {
  let out = src;
  for (let i = 0; i < 4 && out.includes('$'); i++)
    out = out.replace(/\$([A-Z][A-Z0-9]*)/g, (_, name: string) => {
      const v = table[name];
      if (v === undefined) throw new Error(`unknown macro $${name} in "${src}"`);
      return v;
    });
  if (out.includes('$')) throw new Error(`macro expansion did not finish in "${src}"`);
  return out;
}
