import { DAY, DAY_ROUNDS, WINDOWS, CASTER_DAMAGE_SLOT_SHARE, type ClassResult } from '../scenario';

/**
 * The play engine of the six-axis model: the legacy `src/sim/engine.ts` generalised. A `Cast` is one way to spend a lane
 * (and maybe a spell slot or a pool) with a value per round of effect on the axis being measured. The engine plays
 * encounters of three rounds and the six-encounter day (two short rests) and reports burst (round 1), nova (the first
 * three rounds), sustained (the whole day) and atWill (nothing spent).
 *
 * Lanes: action, bonus, reaction are contested (one cast per lane per round, the best affordable); `extra` is a second
 * Action (Action Surge); `free` casts are riders: every affordable one applies every round.
 * A lasting effect (rounds > 1) cannot be cast again while it runs: a concentration one blocks every concentration
 * cast, any other blocks only itself.
 *
 * Uses: one apply of a cast is one use, everywhere (atWill, burst, nova, sustained). `maxPerFight` caps the uses of a name in
 * one fight, a pool pays `cost` per use, a slot cast pays a slot. A free rider with a pool or `maxPerFight` is therefore a use
 * on each round it is applied (at most one per round per name), never a free every-round effect; only pool-free,
 * slot-free casts are at will, and `maxPerFight` caps them too.
 *
 * Round state for `needs`: lanes are played in the order action, bonus, reaction, extra, free, so by the time the free riders
 * are tried the engine knows whether the action was an Attack or a spell (`kind`), and whether the bonus action was spent. A
 * round whose action lane stays empty (nothing affordable has value on this axis) is the character's default action:
 * `defaultAction` (the weapon Attack for a build with a weapon, else a spell).
 */
export type CastLane = 'action' | 'bonus' | 'reaction' | 'extra' | 'free';
export const CAST_LANES: CastLane[] = ['action', 'bonus', 'reaction', 'extra', 'free'];
/** What a cast is, for riders that `need` an action type (`Feature.needs`). */
export type CastKind = 'attack' | 'spell';
export type CastNeeds = 'attack' | 'spell' | 'bonus-free';

export interface Cast {
  /** lock and grouping key (the spell or feature name) */
  name: string;
  lane: CastLane;
  /** spell slot level paid, 0 = none */
  slot: number;
  /** pool id and units per use */
  pool?: string;
  cost: number;
  conc: boolean;
  rounds: number;
  laneRounds: number;
  maxPerFight?: number;
  /** attack or spell: sets the round state that casts with `needs` read */
  kind?: CastKind;
  /** applies only on rounds with this action type (or, for `bonus-free`, with the bonus action still free) */
  needs?: CastNeeds;
  /** value per round of effect */
  perRound: number;
}

export interface PoolDef {
  per: 'encounter' | 'short' | 'long';
  n: number;
}
export interface Resources {
  /** slots per spell level, index 0 = 1st level */
  slots: number[];
  /** pact magic: slots come back on every short rest */
  pact: boolean;
  /** spell levels recovered once a day (Arcane / Natural Recovery, none above 5th) */
  recovery: number;
  pools: Record<string, PoolDef>;
}

interface Inventory {
  slots: number[];
  pools: Map<string, number>;
}

function slotsFor(res: Resources, share: number, withRecovery: boolean): number[] {
  const slots = res.slots.map((n) => n * share);
  let budget = withRecovery ? res.recovery : 0;
  for (let lv = 5; lv >= 1 && budget > 0;) {
    if (lv <= budget && (res.slots[lv - 1] ?? 0) > 0) {
      slots[lv - 1] = (slots[lv - 1] ?? 0) + share;
      budget -= lv;
    } else lv--;
  }
  return slots;
}

function refresh(inv: Inventory, res: Resources, kind: 'encounter' | 'short' | 'long' | 'all') {
  for (const [id, p] of Object.entries(res.pools)) {
    if (kind === 'all' || p.per === kind) inv.pools.set(id, p.n);
    // a short rest also refreshes encounter pools, a long rest everything
    else if (kind === 'long' || (kind === 'short' && p.per === 'encounter')) inv.pools.set(id, p.n);
  }
}

function afford(inv: Inventory, c: Cast): { fraction: number; pay: (f: number) => void } {
  let f = 1;
  if (c.slot > 0) f = Math.min(f, inv.slots[c.slot - 1] ?? 0);
  if (c.pool) f = Math.min(f, (inv.pools.get(c.pool) ?? 0) / c.cost);
  f = Math.min(1, Math.max(0, f));
  return {
    fraction: f,
    pay: (x) => {
      if (c.slot > 0) inv.slots[c.slot - 1] = (inv.slots[c.slot - 1] ?? 0) - x;
      if (c.pool) inv.pools.set(c.pool, (inv.pools.get(c.pool) ?? 0) - x * c.cost);
    },
  };
}

/** Plays one fight; returns the value of each round. */
function fight(casts: Cast[], inv: Inventory, rounds: number, defaultAction?: CastKind): number[] {
  const out = new Array<number>(rounds).fill(0);
  const busy: Partial<Record<CastLane, number>> = {};
  const busyKind: Partial<Record<CastLane, CastKind | undefined>> = {};
  const lockUntil = new Map<string, number>();
  let concUntil = 0;
  const uses = new Map<string, number>();
  const blocked = (c: Cast, r: number) =>
    (c.conc && r < concUntil) ||
    (c.rounds > 1 && r < (lockUntil.get(c.name) ?? 0)) ||
    (c.maxPerFight !== undefined && (uses.get(c.name) ?? 0) >= c.maxPerFight);
  const apply = (c: Cast, fraction: number, pay: (f: number) => void, r: number) => {
    pay(fraction);
    const eff = Math.min(c.rounds, rounds - r);
    for (let k = 0; k < eff; k++) out[r + k]! += fraction * c.perRound;
    uses.set(c.name, (uses.get(c.name) ?? 0) + 1);
    if (c.rounds > 1) lockUntil.set(c.name, r + eff);
    if (c.conc) concUntil = r + eff;
  };
  for (let r = 0; r < rounds; r++) {
    let actionKind: CastKind | undefined;
    let actionTaken = false;
    let bonusTaken = false;
    const stateOk = (n: CastNeeds | undefined) =>
      n === undefined ||
      (n === 'attack' && actionKind === 'attack') ||
      (n === 'spell' && actionKind === 'spell') ||
      (n === 'bonus-free' && !bonusTaken);
    for (const lane of CAST_LANES) {
      if (lane === 'free') {
        // a round whose action lane stayed empty is the default action
        if (!actionTaken) actionKind = defaultAction;
        // every affordable rider applies; one cast per name (the best slot level)
        const byName = new Map<
          string,
          { c: Cast; f: number; pay: (f: number) => void; v: number }
        >();
        for (const c of casts) {
          if (c.lane !== 'free' || blocked(c, r) || c.perRound === 0 || !stateOk(c.needs)) continue;
          const { fraction, pay } = afford(inv, c);
          if (fraction <= 1e-9) continue;
          const v = fraction * c.perRound * Math.min(c.rounds, rounds - r);
          const cur = byName.get(c.name);
          if (!cur || v > cur.v) byName.set(c.name, { c, f: fraction, pay, v });
        }
        for (const b of byName.values()) apply(b.c, b.f, b.pay, r);
        continue;
      }
      if ((busy[lane] ?? 0) > 0) {
        busy[lane]! -= 1;
        if (lane === 'action') {
          actionTaken = true;
          actionKind = busyKind.action;
        }
        if (lane === 'bonus') bonusTaken = true;
        continue;
      }
      let best: { c: Cast; f: number; pay: (f: number) => void; score: number } | null = null;
      for (const c of casts) {
        if (c.lane !== lane || c.perRound <= 0 || blocked(c, r) || !stateOk(c.needs)) continue;
        const { fraction, pay } = afford(inv, c);
        if (fraction <= 1e-9) continue;
        const left = rounds - r;
        const score =
          (fraction * c.perRound * Math.min(c.rounds, left)) / Math.min(c.laneRounds, left);
        if (!best || score > best.score) best = { c, f: fraction, pay, score };
      }
      if (!best) continue;
      apply(best.c, best.f, best.pay, r);
      busy[lane] = Math.min(best.c.laneRounds, rounds - r) - 1;
      busyKind[lane] = best.c.kind;
      if (lane === 'action') {
        actionTaken = true;
        actionKind = best.c.kind;
      }
      if (lane === 'bonus') bonusTaken = true;
    }
  }
  return out;
}

/**
 * What one round is worth with nothing spent: one fight played with only the casts that cost nothing (no slot, no pool),
 * with the caps and locks of a real fight, per round.
 */
function atWillOf(casts: Cast[], defaultAction?: CastKind): number {
  const free = casts.filter((c) => c.slot === 0 && !c.pool && c.lane !== 'extra');
  const inv: Inventory = { slots: [], pools: new Map() };
  return fight(free, inv, DAY.rounds, defaultAction).reduce((a, b) => a + b, 0) / DAY.rounds;
}

/** Plays the whole day with a set of casts; returns the total value over the day's rounds. */
function dayTotal(casts: Cast[], res: Resources, share: number, defaultAction?: CastKind): number {
  const day: Inventory = { slots: slotsFor(res, share, true), pools: new Map() };
  const window = Math.ceil(DAY.encounters / WINDOWS);
  let total = 0;
  for (let e = 0; e < DAY.encounters; e++) {
    if (e === 0) refresh(day, res, 'all');
    else if (e % window === 0) {
      refresh(day, res, 'short');
      if (res.pact) day.slots = slotsFor(res, share, false);
    }
    refresh(day, res, 'encounter');
    total += fight(casts, day, DAY.rounds, defaultAction).reduce((a, b) => a + b, 0);
  }
  return total;
}

/**
 * Per axis, the best subset of the casts: the greedy round-by-round play can lose value by adding a cast (a reaction
 * that eats a slot every round, a bonus cast that blocks a stronger one). Backward elimination by cast name: drop the
 * name whose removal raises the day total the most, until no removal helps. The result is never worse than the
 * full set and never worse than the full set minus any single name (the first step looks at all of them), so adding a
 * listed spell or feature can never lower the axis.
 */
function bestSubset(
  casts: Cast[],
  res: Resources,
  share: number,
  defaultAction?: CastKind,
): { casts: Cast[]; total: number } {
  let cur = casts;
  let total = dayTotal(cur, res, share, defaultAction);
  const names = (cs: Cast[]) => [...new Set(cs.map((c) => c.name))];
  for (let guard = 0; guard < 64; guard++) {
    // a cast with a negative value is a cost (Reckless Attack's cut), never an option to drop
    const ns = names(
      cur.filter((c) => c.perRound >= 0 && !cur.some((d) => d.name === c.name && d.perRound < 0)),
    );
    if (ns.length <= 1) break;
    let best: { cs: Cast[]; t: number } | null = null;
    for (const n of ns) {
      const cs = cur.filter((c) => c.name !== n);
      const t = dayTotal(cs, res, share, defaultAction);
      if (t > total * (1 + 1e-9) + 1e-12 && (!best || t > best.t)) best = { cs, t };
    }
    if (!best) break;
    cur = best.cs;
    total = best.t;
  }
  return { casts: cur, total };
}

export function runAxis(
  allCasts: Cast[],
  res: Resources,
  share = CASTER_DAMAGE_SLOT_SHARE,
  defaultAction?: CastKind,
): ClassResult {
  const { casts, total } = bestSubset(allCasts, res, share, defaultAction);
  const atWill = atWillOf(casts, defaultAction);
  const fresh = (): Inventory => {
    const inv: Inventory = { slots: slotsFor(res, 1, false), pools: new Map() };
    refresh(inv, res, 'all');
    return inv;
  };
  // burst and nova may use every cast (a one-round or one-fight peak does not care about the rest of the day)
  const peak = (cs: Cast[]) => ({
    burst: fight(cs, fresh(), 1, defaultAction)[0]!,
    nova: fight(cs, fresh(), DAY.rounds, defaultAction).reduce((a, b) => a + b, 0) / DAY.rounds,
  });
  const pr = peak(casts);
  const pa = casts === allCasts ? pr : peak(allCasts);
  const burst = Math.max(pr.burst, pa.burst);
  const nova = Math.max(pr.nova, pa.nova);
  return {
    burst: Math.max(burst, atWill),
    nova: Math.max(nova, atWill),
    sustained: Math.max(total / DAY_ROUNDS, atWill),
    atWill,
  };
}
