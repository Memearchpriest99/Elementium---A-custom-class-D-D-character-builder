import { type AnyAxis } from '../engine';
import { type PCtx } from '../party';
import { damagePerAttack, damagePerHit, hitOnYouChance, wardOf } from '../primitives';

// -- values ---------------------------------------------------------------------------------------------------------
// Weaver-only value helpers: a card line is a partial record of damage-equivalent per axis.

export type V = Partial<Record<AnyAxis, number>>;
export interface Bolts {
  anyHit: number;
  hits: number;
  p: number;
  uses: number;
  dist: number[];
}
/** What a card line reads: the party, the bolts of one Action, and the chassis bolt damage. */
export interface X {
  c: PCtx;
  k: Bolts;
  w: number;
}
export type F = (x: X) => V;
export const AX: AnyAxis[] = ['damage', 'heal', 'support', 'defense'];

export const e = (c: PCtx) => c.enemy.per;

/** What `pts` more points of Ward reduction are worth, as support (an ally-equivalent) and as the character's own defense. */
export const wardAddS = (c: PCtx, pts: number) =>
  Math.min(wardOf(c) + pts, damagePerHit(c)) - Math.min(wardOf(c), damagePerHit(c));
export const wardAddF = (c: PCtx, pts: number) =>
  hitOnYouChance(c) *
  (Math.min(wardOf(c) + pts, damagePerAttack(c)) - Math.min(wardOf(c), damagePerAttack(c)));
export const wardAdd = (c: PCtx, pts: number): V => ({
  support: wardAddS(c, pts),
  defense: wardAddF(c, pts),
});
export const T3 = (c: PCtx) => Math.min(c.T, 3);
export const sup = (n: number): V => ({ support: n });
export const add = (...vs: V[]): V => {
  const out: V = {};
  for (const v of vs) for (const a of AX) if (v[a]) out[a] = (out[a] ?? 0) + v[a]!;
  return out;
};
export const scale = (v: V, f: number): V =>
  Object.fromEntries(Object.entries(v).map(([a, n]) => [a, (n as number) * f])) as V;
export const hit = (x: X) => x.k.anyHit;
/** Bolt rider values are for a bolt that hits one creature. */
export const onHit = (x: X, v: V) => scale(v, hit(x));
