import { ABILITIES, type Ability } from '../../data/schemas';

export type Scores = Record<Ability, number>;

export const POINT_BUY_BUDGET = 27;
export const POINT_BUY_MIN = 8;
export const POINT_BUY_MAX = 15;
const COST: Record<number, number> = { 8: 0, 9: 1, 10: 2, 11: 3, 12: 4, 13: 5, 14: 7, 15: 9 };

export const defaultScores = (): Scores => ({ str: 8, dex: 8, con: 8, int: 8, wis: 8, cha: 8 });
export const abilityMod = (score: number) => Math.floor((score - 10) / 2);
export const fmtMod = (n: number) => (n >= 0 ? `+${n}` : String(n));

export const costOf = (score: number) => COST[score] ?? Infinity;
export const pointsSpent = (s: Scores) => ABILITIES.reduce((n, a) => n + costOf(s[a]), 0);
export const pointsLeft = (s: Scores) => POINT_BUY_BUDGET - pointsSpent(s);
export const isValidPointBuy = (s: Scores) =>
  ABILITIES.every(
    (a) => Number.isInteger(s[a]) && s[a] >= POINT_BUY_MIN && s[a] <= POINT_BUY_MAX,
  ) && pointsLeft(s) >= 0;

export const canRaise = (s: Scores, a: Ability) =>
  s[a] < POINT_BUY_MAX && costOf(s[a] + 1) - costOf(s[a]) <= pointsLeft(s);
export const canLower = (s: Scores, a: Ability) => s[a] > POINT_BUY_MIN;

/** Returns a new Scores with `a` changed by `delta` if legal, otherwise the same object. */
export function adjust(s: Scores, a: Ability, delta: 1 | -1): Scores {
  if (delta === 1 ? !canRaise(s, a) : !canLower(s, a)) return s;
  return { ...s, [a]: s[a] + delta };
}
