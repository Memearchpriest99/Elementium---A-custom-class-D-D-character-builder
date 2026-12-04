import type { PCtx } from './party';
import { DAY, DAY_ROUNDS, WINDOWS, type ClassResult } from './scenario';

/**
 * Evaluates what a set of plays gives on each of the three axes. A play is one thing a character can do (cast a spell,
 * use a class feature, spend chi) with a value per round of effect on each axis it feeds. The engine does what the
 * damage models did by hand: burst (round 1), nova (the first three rounds) and sustained (the six-encounter day), with
 * the day's resources spent on the axis in question. It is generic over spell slots and chi.
 */
export type Axis = 'damage' | 'heal' | 'support';
/** The three axes plus durability: damage the character does not take. */
export type AnyAxis = Axis | 'defense';
export const AXES: Axis[] = ['damage', 'heal', 'support'];
export const AXIS_LABEL: Record<Axis, string> = {
  damage: 'Damage',
  heal: 'Healing',
  support: 'Support',
};
export type Lane = 'action' | 'bonus' | 'reaction';

export interface Play {
  name: string;
  lane: Lane;
  /** class level it becomes available */
  from?: number;
  /** last class level it applies (a later play replaces it) */
  until?: number;
  /** a spell: the lowest slot level it can be cast with (higher slots call `per` with their level) */
  slot?: number;
  /** a chi cost */
  chi?: number;
  /** a limited class feature: uses per short rest or per long rest, shared between plays with the same pool id */
  pool?: { id: string; per: 'encounter' | 'short' | 'long'; n: (level: number) => number };
  /** rounds of a fight the effect is worth (1 for instant; 3 for a concentration spell that lasts the fight) */
  rounds: number;
  /** rounds of its lane it takes up (an action spell used every turn, like Call Lightning, takes the action each round) */
  laneRounds?: number;
  conc?: boolean;
  /** value per round of effect, per axis */
  per: Partial<Record<AnyAxis, (c: PCtx, slot: number) => number>>;
}

export type Resources =
  | {
      kind: 'slots';
      /** slots per spell level, index 0 = 1st level */ slots: number[];
      /** slot levels recovered once per day (Arcane / Natural Recovery) */ recovery?: number;
    }
  | { kind: 'chi'; max: number };

/** Share of the day's slots or chi spent on the axis being measured; the rest goes to the other two roles. */
export const AXIS_SHARE = 0.75;

interface Cast {
  play: Play;
  slot: number;
  perRound: number;
  rounds: number;
  laneRounds: number;
}

function castsFor(plays: Play[], axis: AnyAxis, c: PCtx, res: Resources): Cast[] {
  const out: Cast[] = [];
  const maxSlot = res.kind === 'slots' ? res.slots.length : 0;
  for (const play of plays) {
    const per = play.per[axis];
    if (!per || (play.from ?? 1) > c.level || (play.until ?? 99) < c.level) continue;
    const base = { play, rounds: play.rounds, laneRounds: play.laneRounds ?? 1 };
    if (play.slot !== undefined) {
      for (let l = play.slot; l <= maxSlot; l++)
        if ((res.kind === 'slots' ? (res.slots[l - 1] ?? 0) : 0) > 0)
          out.push({ ...base, slot: l, perRound: per(c, l) });
    } else out.push({ ...base, slot: 0, perRound: per(c, 0) });
  }
  return out;
}

interface Inventory {
  slots: number[];
  chi: number;
  pools: Map<string, number>;
}

function newInventory(res: Resources, share: number, withRecovery = false): Inventory {
  if (res.kind === 'slots') {
    const slots = res.slots.map((n) => n * share);
    // Arcane / Natural Recovery: once per day, recover slots worth up to `recovery` levels (none above 5th)
    let budget = withRecovery ? (res.recovery ?? 0) : 0;
    for (let lv = 5; lv >= 1 && budget > 0;) {
      if (lv <= budget && (res.slots[lv - 1] ?? 0) > 0) {
        slots[lv - 1] = (slots[lv - 1] ?? 0) + share;
        budget -= lv;
      } else lv--;
    }
    return { slots, chi: 0, pools: new Map() };
  }
  return { slots: [], chi: (res.max + Math.ceil(res.max / 2)) * share, pools: new Map() };
}

/** How much of a cast the inventory can pay for (0..1), and the spend if it is made. */
function afford(inv: Inventory, cast: Cast, level: number): { fraction: number; pay: () => void } {
  const { play, slot } = cast;
  if (play.slot !== undefined) {
    const have = inv.slots[slot - 1] ?? 0;
    const f = Math.min(1, have);
    return {
      fraction: f,
      pay: () => {
        inv.slots[slot - 1] = have - f;
      },
    };
  }
  if (play.chi !== undefined || play.pool) {
    const chiF = play.chi === undefined || play.chi === 0 ? 1 : Math.min(1, inv.chi / play.chi);
    const have = play.pool ? (inv.pools.get(play.pool.id) ?? 0) : 1;
    const f = Math.min(chiF, play.pool ? Math.min(1, have) : 1);
    void level;
    return {
      fraction: f,
      pay: () => {
        if (play.chi) inv.chi -= f * play.chi;
        if (play.pool) inv.pools.set(play.pool.id, have - f);
      },
    };
  }
  return { fraction: 1, pay: () => undefined };
}

function refreshPools(
  inv: Inventory,
  plays: Play[],
  level: number,
  kind: 'encounter' | 'short' | 'long' | 'both',
) {
  for (const p of plays) {
    if (!p.pool) continue;
    if (kind === 'both' || p.pool.per === kind) inv.pools.set(p.pool.id, p.pool.n(level));
  }
}

/** Plays one encounter on one axis, choosing the best available cast for each lane each round. Returns damage-equivalent per round. */
function encounter(
  casts: Cast[],
  inv: Inventory,
  level: number,
  rounds: number,
  perChi = false,
): number[] {
  const perRound = new Array<number>(rounds).fill(0);
  const busy: Record<Lane, number> = { action: 0, bonus: 0, reaction: 0 };
  let concUntil = 0;
  for (let r = 0; r < rounds; r++) {
    for (const lane of ['action', 'bonus', 'reaction'] as Lane[]) {
      if (busy[lane] > 0) {
        busy[lane] -= 1;
        continue;
      }
      let best: { cast: Cast; fraction: number; pay: () => void; score: number } | null = null;
      for (const cast of casts) {
        if (cast.play.lane !== lane) continue;
        if (cast.play.conc && r < concUntil) continue;
        const { fraction, pay } = afford(inv, cast, level);
        if (fraction <= 1e-9) continue;
        const left = rounds - r;
        const eff = Math.min(cast.rounds, left);
        const lane1 = Math.min(cast.laneRounds, left);
        // when chi has to last the day, a player picks the play that gives the most per chi, not the biggest one
        const score =
          (fraction * cast.perRound * eff) / lane1 / (perChi && cast.play.chi ? cast.play.chi : 1);
        if (!best || score > best.score) best = { cast, fraction, pay, score };
      }
      if (!best) continue;
      best.pay();
      const left = rounds - r;
      const eff = Math.min(best.cast.rounds, left);
      for (let k = 0; k < eff; k++) perRound[r + k]! += best.fraction * best.cast.perRound;
      busy[lane] = Math.min(best.cast.laneRounds, left) - 1;
      if (best.cast.play.conc) concUntil = r + eff;
    }
  }
  return perRound;
}

/** The free plays only: what one round is worth without spending anything. */
function atWillOf(casts: Cast[]): number {
  const best: Record<Lane, number> = { action: 0, bonus: 0, reaction: 0 };
  for (const cast of casts) {
    const free = cast.play.slot === undefined && cast.play.chi === undefined && !cast.play.pool;
    if (free) best[cast.play.lane] = Math.max(best[cast.play.lane], cast.perRound);
  }
  return best.action + best.bonus + best.reaction;
}

export interface Extras {
  /** value per axis outside combat over the day (Song of Rest) */ day?: Partial<
    Record<Axis, (c: PCtx) => number>
  >;
}

export function evaluateAxis(
  plays: Play[],
  res: Resources,
  c: PCtx,
  axis: AnyAxis,
  extras: Extras = {},
): ClassResult {
  const casts = castsFor(plays, axis, c, res);
  const atWill = atWillOf(casts);

  // burst: round 1 with everything available
  const inv1 = newInventory(res, 1);
  refreshPools(inv1, plays, c.level, 'both');
  const burst = encounter(casts, inv1, c.level, 1)[0]!;

  // nova: the first three rounds, resources spent freely
  const inv3 = newInventory(res, 1);
  refreshPools(inv3, plays, c.level, 'both');
  const nova = encounter(casts, inv3, c.level, DAY.rounds).reduce((a, b) => a + b, 0) / DAY.rounds;

  // sustained: the day, with the axis share of slots or chi and the class features refreshed at each rest
  const runDay = (list: Cast[]) => {
    const day = newInventory(res, AXIS_SHARE, true);
    let total = 0;
    for (let e = 0; e < DAY.encounters; e++) {
      if (e === 0) refreshPools(day, plays, c.level, 'both');
      else if (e % Math.ceil(DAY.encounters / WINDOWS) === 0)
        refreshPools(day, plays, c.level, 'short');
      refreshPools(day, plays, c.level, 'encounter');
      total += encounter(list, day, c.level, DAY.rounds, res.kind === 'chi').reduce(
        (a, b) => a + b,
        0,
      );
    }
    return total;
  };
  let total: number;
  if (res.kind === 'chi') {
    // chi has to last the day, so a player spends it where it does the most per chi: try every efficiency cut-off, keep the best day
    const eff = (k: Cast) => (k.play.chi ? (k.perRound * k.rounds) / k.play.chi : Infinity);
    const cuts = [0, ...new Set(casts.filter((k) => k.play.chi).map(eff))];
    total = Math.max(...cuts.map((cut) => runDay(casts.filter((k) => eff(k) >= cut))));
  } else total = runDay(casts);
  total += (axis === 'defense' ? 0 : extras.day?.[axis]?.(c)) ?? 0;
  return {
    burst: Math.max(burst, atWill),
    nova: Math.max(nova, atWill),
    sustained: Math.max(total / DAY_ROUNDS, atWill),
    atWill,
  };
}

export function evaluate(
  plays: Play[],
  res: Resources,
  c: PCtx,
  extras: Extras = {},
): Record<Axis, ClassResult> {
  return {
    damage: evaluateAxis(plays, res, c, 'damage', extras),
    heal: evaluateAxis(plays, res, c, 'heal', extras),
    support: evaluateAxis(plays, res, c, 'support', extras),
  };
}
