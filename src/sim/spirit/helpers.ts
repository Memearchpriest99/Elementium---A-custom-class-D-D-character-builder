import { type AnyAxis, type Play } from '../engine';
import { FRONT_SHARE, type PCtx } from '../party';
import { disadvantage, wardSupport, wardDefense } from '../primitives';
import { Side, BaseElement, SpiritBuild, SPIRIT } from './rules';

// -- shared value helpers -------------------------------------------------------------------------------------------

export type Per = Partial<Record<AnyAxis, (c: PCtx, slot: number) => number>>;
export interface Rider {
  damage?: (c: PCtx) => number;
  heal?: (c: PCtx) => number;
  support?: (c: PCtx) => number;
  defense?: (c: PCtx) => number;
  /** support from giving a creature disadvantage on its attacks, and from giving attacks against it advantage: these do not stack, so the riders' total is capped at one application */
  dis?: (c: PCtx) => number;
  adv?: (c: PCtx) => number;
}
export interface Bolts {
  anyHit: number;
  hits: number;
  /** hit chance of one bolt */ p: number;
  /** bolts in one Action */ uses: number;
}
export const free = (id: string, n: (level: number) => number = () => 1) => ({
  id,
  per: 'encounter' as const,
  n,
});
/** A feature whose first use each combat costs nothing and later uses cost 1 chi. */
export const twice = (play: Play, freePerFight: (level: number) => number = () => 1): Play[] => [
  {
    ...play,
    name: `${play.name} (first use)`,
    pool: free(play.name, freePerFight),
    chi: undefined,
  },
  { ...play, chi: 1 },
];
/** Damage prevented per round by +`bonus` armor class on `n` front-line creatures. */
export const acBuff = (c: PCtx, n: number, bonus: number) =>
  n * FRONT_SHARE * c.enemy.total * 0.05 * bonus;
/** Damage-equivalent of one creature held down for a round (restrained: its attacks have disadvantage, attacks against it have advantage). */
export const restrained = (c: PCtx) =>
  disadvantage(c) + SPIRIT.restrainedAllyShare * c.allies * c.ally.dpr * c.advGain;
/** A zone's or a bonus action's disadvantage, less what the free riders already give the target: the condition does not stack. */
export const beyond = (value: number, dis: (c: PCtx) => number, c: PCtx) =>
  Math.max(0, value - Math.min(dis(c), value));
export const plusFn = (a?: (c: PCtx, k: number) => number, b?: (c: PCtx, k: number) => number) =>
  a || b ? (c: PCtx, k: number) => (a?.(c, k) ?? 0) + (b?.(c, k) ?? 0) : undefined;
/** What one Elemental Ward is worth on each axis, plus the extras of the mastery nodes (and a mix, for `wardPlus`). */
export const wardPer = (...extras: Per[]): Per => {
  const sum = (axis: AnyAxis) =>
    extras
      .map((e) => e[axis])
      .reduce<((c: PCtx, k: number) => number) | undefined>((a, f) => plusFn(a, f), undefined);
  const out: Per = {
    support: plusFn(wardSupport, sum('support')),
    defense: plusFn((c) => wardDefense(c), sum('defense')),
  };
  const heal = sum('heal'),
    damage = sum('damage');
  if (heal) out.heal = heal;
  if (damage) out.damage = damage;
  return out;
};
/**
 * A mix that rides on Elemental Ward: the Ward (1 chi, the Reaction) plus the extras; at level 15 the first one each combat costs no chi.
 * It replaces the plain Ward in the engine (it is worth at least as much on every axis), so it never competes with it for the Reaction.
 */
export const wardPlus = (name: string, g: 0 | 1 | 2, extra: Per, tree: Per = {}): Play[] => {
  const play: Play = {
    name,
    lane: 'reaction',
    from: 7,
    rounds: 1,
    per: wardPer(extra, tree),
    chi: 1,
  };
  return g >= 2
    ? [{ ...play, name: `${name} (first use)`, chi: undefined, pool: free(name) }, play]
    : [play];
};
/** Average of the Aspect rider at a Rank (0 at Rank 0), in the shape the rules currently use. */
export const aspectValue = (rank: number) => {
  if (rank <= 0) return 0;
  switch (SPIRIT.aspectShape) {
    case 'flat':
      return rank + SPIRIT.riderDie;
    case 'cap3':
      return Math.min(rank, 3) * SPIRIT.riderDie;
    case 'd3':
      return rank * 2;
    default:
      return rank * SPIRIT.riderDie;
  }
};
export const sumRiders = (list: Rider[], axis: keyof Rider) => (c: PCtx) =>
  list.reduce((a, r) => a + (r[axis]?.(c) ?? 0), 0);
/** The riders' support: what they give outright, plus disadvantage on the target's attacks and advantage on attacks against it, each counted once (never more than one creature's worth, two when the riders can reach two). */
export const supportOf = (list: Rider[]) => (c: PCtx) =>
  sumRiders(list, 'support')(c) +
  Math.min(sumRiders(list, 'dis')(c), disadvantage(c) * Math.min(c.T, 2)) +
  Math.min(sumRiders(list, 'adv')(c), c.allies * c.ally.dpr * c.advGain);

export interface MixOut {
  plays?: Play[];
  rider?: Rider;
}
export interface MixCtx {
  b: SpiritBuild;
  level: number;
  bolts: Bolts;
  /** Rank in the mix's side */ R: number;
  g: 0 | 1 | 2;
  /** extras the Spirit's mastery nodes add to every Ward */ ward: Per;
  /** disadvantage on the target's attacks the free riders already give (it does not stack) */ dis: (
    c: PCtx,
  ) => number;
}
export interface Mix {
  id: string;
  side: Side;
  element: BaseElement;
  name: string;
  vessel: 'side' | 'element';
  build: (m: MixCtx) => MixOut;
}

// -- the 24 mixes ---------------------------------------------------------------------------------------------------

/**
 * A bonus-action or action mix. One that lasts several rounds is flagged `conc`, which in the engine means a second casting while the first
 * lasts adds nothing (without it the engine recasts the effect every round and stacks the copies, which doubled the zones).
 */
export const act = (
  name: string,
  lane: Play['lane'],
  per: Per,
  extra: Partial<Play> = {},
): Play[] =>
  twice({
    name,
    lane,
    from: 7,
    rounds: 1,
    per,
    ...(extra.rounds && extra.rounds > 1 && !extra.laneRounds ? { conc: true } : {}),
    ...extra,
  } as Play);
