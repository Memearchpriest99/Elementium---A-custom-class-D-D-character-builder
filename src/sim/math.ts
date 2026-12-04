/** Small expected-value helpers shared by every class model. Nothing here rolls dice. */
export const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x));

/** A pool of dice reduced to what the models need: its average, and its maximum (Overheat, Overchannel). */
export interface Dice {
  avg: number;
  max: number;
}
export const dice = (n: number, sides: number): Dice => ({
  avg: (n * (sides + 1)) / 2,
  max: n * sides,
});
export const sumDice = (list: Dice[]): Dice => ({
  avg: list.reduce((a, d) => a + d.avg, 0),
  max: list.reduce((a, d) => a + d.max, 0),
});

/** Hit and critical chances for an attack roll: a natural 20 (or a wider crit range) always hits, a natural 1 always misses. */
export function attackOdds(
  bonus: number,
  ac: number,
  critMin = 20,
  advantage = false,
): { pHit: number; pCrit: number } {
  const single = (b: number, cm: number) => ({
    pCrit: (21 - cm) / 20,
    pHit: Math.max((21 - cm) / 20, clamp((21 + b - ac) / 20, 0.05, 0.95)),
  });
  const s = single(bonus, critMin);
  return advantage ? { pHit: 1 - (1 - s.pHit) ** 2, pCrit: 1 - (1 - s.pCrit) ** 2 } : s;
}

/** Expected damage of one attack: `dice` double on a critical hit, `flat` does not. */
export function attackDamage(
  d: { dice: number; flat?: number },
  bonus: number,
  ac: number,
  critMin = 20,
): number {
  const { pHit, pCrit } = attackOdds(bonus, ac, critMin);
  return pHit * (d.dice + (d.flat ?? 0)) + pCrit * d.dice;
}

/** The creature fails a save when d20 + its bonus is below the DC (no automatic success or failure on 1 or 20). */
export const failChance = (dc: number, saveBonus: number) => clamp((dc - saveBonus - 1) / 20, 0, 1);

/** Expected damage of a save effect on one creature (half damage on a success when `half`). */
export const saveDamage = (avg: number, pFail: number, half: boolean) =>
  avg * (pFail + (half ? 0.5 : 0) * (1 - pFail));

/** Distribution of the number of hits from independent attacks with the given hit chances. */
export function hitDistribution(ps: number[]): number[] {
  let dist = [1];
  for (const p of ps) {
    const next = new Array<number>(dist.length + 1).fill(0);
    dist.forEach((q, k) => {
      next[k]! += q * (1 - p);
      next[k + 1]! += q * p;
    });
    dist = next;
  }
  return dist;
}
export const atLeast = (dist: number[], k: number) => dist.slice(k).reduce((a, b) => a + b, 0);
export const expectedHits = (ps: number[]) => ps.reduce((a, b) => a + b, 0);
