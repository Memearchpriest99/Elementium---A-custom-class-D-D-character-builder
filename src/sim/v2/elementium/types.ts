import type { GameData } from '../../../core/character/derived';
import type { Element } from '../../../core/config';

/**
 * Share of the benchmark enemy's damage that is of each damage type (model convention, docs/sim-findings/v2-judging-elementium.md):
 * weapons and claws dominate (a Barbarian's Rage counts bludgeoning, piercing and slashing as 0.9 in the v2 baseline; 0.75 here
 * for the three together, the rest is spread over the elemental types). Browser-safe: plain data.
 */
export const TYPE_SHARE: Record<string, number> = {
  bludgeoning: 0.2,
  piercing: 0.27,
  slashing: 0.28,
  fire: 0.08,
  cold: 0.05,
  lightning: 0.04,
  thunder: 0.03,
  poison: 0.05,
  necrotic: 0.05,
  radiant: 0.03,
};

export const typesOf = (d: GameData, els: Element[]): string[] => [
  ...new Set(els.flatMap((e) => d.cls.elementBending.elements[e]?.damage ?? [])),
];
export const shareOf = (types: string[]): number =>
  Math.min(
    0.95,
    types.reduce((s, t) => s + (TYPE_SHARE[t] ?? 0), 0),
  );
/** Share of incoming damage that is of a type one of the character's elements can deal (the Ward prof bonus, the Redirect trigger). */
export const matchShare = (d: GameData, els: Element[]): number => shareOf(typesOf(d, els));
