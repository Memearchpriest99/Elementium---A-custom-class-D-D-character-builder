import { type AnyAxis, type Play } from '../engine';
import { saveDamage, atLeast } from '../math';
import { type PCtx } from '../party';
import { wardDefense, wardSupport } from '../primitives';
import { AX, Bolts, V, X, add, onHit, scale } from './helpers';
import { featuresAt, FEATURES, offenseValue, defenseValue, pureBolt } from './features';
import { Card, mixOf } from './mixes';
import { WEAVER, type ModeId, type WeaverBuild, type WEl } from './rules';

// -- the modes -------------------------------------------------------------------------------------------------------

/**
 * The Twists a Binding's Body line covers: the Action's Bolt and Blast Twists (one per round, the better) and the Ward Twist (a reaction). Tension Body
 * keeps all three; Fusion Body is trimmed to the Action's Twists (the `fusionBodyWard` what-if re-adds the Ward Twist to measure the trim).
 */
export function bodyTwistUses(binding: WeaverBuild['binding']) {
  const ward = binding !== 'fusion' || WEAVER.fusionBodyWard;
  return {
    action: ['twBolt', 'twBlast'] as ('twBolt' | 'twBlast')[],
    reaction: (ward ? ['twWard'] : []) as 'twWard'[],
  };
}

export interface Mode {
  id: ModeId;
  label: string;
  vessel: WEl;
  other: WEl;
  mix: Card | null;
  pure: WEl | null;
}
export function modesOf(b: WeaverBuild): Mode[] {
  const all: Mode[] = [
    { id: 'a', label: b.a, vessel: b.a, other: b.b, mix: null, pure: b.a },
    { id: 'b', label: b.b, vessel: b.b, other: b.a, mix: null, pure: b.b },
    {
      id: 'ab',
      label: `${b.a}>${b.b}`,
      vessel: b.a,
      other: b.b,
      mix: mixOf(b.a, b.b)!,
      pure: null,
    },
    {
      id: 'ba',
      label: `${b.b}>${b.a}`,
      vessel: b.b,
      other: b.a,
      mix: mixOf(b.b, b.a)!,
      pure: null,
    },
  ];
  return b.only ? all.filter((m) => b.only!.includes(m.id)) : all;
}

// -- the kit ----------------------------------------------------------------------------------------------------------

export interface Kit {
  plays: Play[];
  /** the plain Ward and Blast, for the baseline */
  ward: Play;
  blastPlain: Play;
  /** extra Ward reduction of this build's mix and Deepening, summed as plays (carried in `plays`) */
}

/** Builds the plays of a Weaver at a level. */
export function weaverKit(b: WeaverBuild, level: number, k: Bolts, atWill: number): Kit {
  const feats = featuresAt(b, level).map((id) => FEATURES.find((f) => f.id === id)!);
  const binding = level >= 10 ? b.binding : undefined;
  const body = level >= 14 && !b.skip?.includes('body');
  const apex = level >= 15 && !b.skip?.includes('apex');
  const modes = modesOf(b);
  const clashFree = b.binding === 'tension' && level >= 10 && WEAVER.clashFreeChi;
  const plainTwist = clashFree
    ? 0
    : b.binding === 'fusion' && apex && WEAVER.convergenceChi !== null
      ? WEAVER.convergenceChi
      : WEAVER.twistChi;
  const twistChi =
    plainTwist === WEAVER.twistChi ? plainTwist * (1 - WEAVER.comboFree) : plainTwist;
  const wardTwistChi = WEAVER.comboWard ? twistChi : plainTwist;
  const boltTwistChi =
    (b.binding === 'fusion' && level >= 10 && WEAVER.fuseFreeTwist) || WEAVER.freeBoltTwist
      ? 0
      : twistChi;
  const plays: Play[] = [];
  const x = (c: PCtx): X => ({ c, k, w: atWill });
  const fold = (f: (xx: X) => V): Partial<Record<AnyAxis, (c: PCtx) => number>> =>
    Object.fromEntries(AX.map((a) => [a, (c: PCtx) => f(x(c))[a] ?? 0])) as Partial<
      Record<AnyAxis, (c: PCtx) => number>
    >;
  const mk = (
    lane: Play['lane'],
    name: string,
    chi: number | undefined,
    from: number,
    f: (xx: X) => V,
  ): Play => ({ name, lane, from, rounds: 1, chi: chi || undefined, per: fold(f) });

  const spread = (c: PCtx) => 1 + WEAVER.concordSpread * (Math.min(k.hits, c.T) - 1);
  const featureOffense = (m: Mode, c: PCtx) =>
    feats
      .filter((f) => f.role === 'off' && f.el === m.vessel)
      .reduce((a, f) => a + offenseValue(f.el, c, k), 0);
  const featureDefense = (m: Mode, c: PCtx): V =>
    add(
      ...feats
        .filter((f) => f.role === 'def' && f.el === m.vessel)
        .map((f) => defenseValue(f.el, c)),
    );

  /** A mode's free Bolt rider (the mix's Bolt effect or the pure effect), with the binding's L10 and L15 additions. */
  const boltRider = (m: Mode, c: PCtx): V => {
    const xx = x(c);
    let v: V = m.mix ? m.mix.bolt(xx) : pureBolt(m.pure!)(xx);
    v = onHit(xx, v);
    if (binding === 'harmony' && m.pure) {
      // Duet: the other element's own additional effect; Concord (L15): on each target hit, plus the best blend's Bolt effect
      const duet = onHit(xx, pureBolt(m.other)(xx));
      const blends = modesOf({ ...b, only: undefined })
        .filter((q) => q.mix)
        .map((q) => onHit(xx, q.mix!.bolt(xx)));
      const best = blends.reduce((a, bb) => (total(bb) > total(a) ? bb : a), {} as V);
      v = add(v, apex ? add(scale(duet, spread(c)), WEAVER.concordBlend ? best : {}) : duet);
    }
    if (binding === 'fusion' && m.mix) {
      // Fuse: a blend bolt also applies the pair's other mix's Bolt effect
      const other = mixOf(m.other, m.vessel)!;
      v = add(v, onHit(xx, other.bolt(xx)));
    }
    return add(v, {
      damage: featureOffense(m, c) + (m.pure ? WEAVER.pureFocus * c.prof * k.anyHit : 0),
    });
  };
  const total = (v: V) => AX.reduce((a, ax) => a + (v[ax] ?? 0), 0);

  /** What Clash adds to a Twist value `v` for `cost` points of damage you take: a Weaver clashes only where it pays, per axis. */
  const clashAdd = (v: V, cost: number): V => {
    const gain = scale(v, WEAVER.clashScale * (apex ? 1 + WEAVER.cataclysmSecond : 1));
    return AX.reduce<V>(
      (acc, ax) => ({
        ...acc,
        [ax]: Math.max(
          0,
          (gain[ax] ?? 0) - cost * WEAVER.clashCostAxis[ax as keyof typeof WEAVER.clashCostAxis],
        ),
      }),
      {},
    );
  };
  /** Clash (L10): double the numbers for PB damage you cannot reduce. At the Apex (Breaking Point) the first each combat is free (one of about three a fight) and a second Clash a turn adds `cataclysmSecond` of one. */
  const clashCost = (c: PCtx) => c.prof * (apex ? 2 / 3 : 1);
  /** The Twist of a blend on a use (`bolt`, `blast` or `ward`): Clash doubles it; Convergence (L15) gives both mixes' Twists on a Blast or Ward. */
  const twistOf = (m: Mode, use: 'twBolt' | 'twBlast' | 'twWard', c: PCtx): V => {
    const xx = x(c);
    const own = m.mix![use](xx);
    const other = mixOf(m.other, m.vessel)![use](xx);
    let v =
      binding === 'fusion' &&
      apex &&
      WEAVER.convergenceBoth &&
      (use !== 'twBolt' || WEAVER.convergenceBolt)
        ? add(own, other)
        : own;
    // when both Twists deal damage only the larger applies
    if (v !== own && WEAVER.fusionOneDamage && (own.damage || other.damage))
      v = { ...v, damage: Math.max(own.damage ?? 0, other.damage ?? 0) };
    if (binding !== 'tension') return v;
    if (!WEAVER.clashFreeChi) return add(v, clashAdd(v, clashCost(c)));
    // free of chi, but the PB damage is always paid
    const gain = scale(v, WEAVER.clashScale * (apex ? 1 + WEAVER.cataclysmSecond : 1));
    return AX.reduce<V>(
      (acc, ax) => ({
        ...acc,
        [ax]:
          (v[ax] ?? 0) +
          (gain[ax] ?? 0) -
          (WEAVER.clashCostAxis[ax as keyof typeof WEAVER.clashCostAxis] ?? 0) *
            clashCost(c) *
            (ax === 'defense' || (gain[ax] ?? 0) > 0 ? 1 : 0),
      }),
      {},
    );
  };

  // The Action's Bolts in each mode: free, one mode for the whole Action
  const baseDamage = (): V => ({ damage: atWill });
  for (const m of modes) {
    plays.push(
      mk('action', `Bolts (${m.label})`, undefined, 3, (xx) =>
        add(baseDamage(), boltRider(m, xx.c)),
      ),
    );
    if (m.mix && !b.noTwists && level >= 3) {
      plays.push(
        mk('action', `Bolts + Twist (${m.label})`, boltTwistChi, 3, (xx) =>
          add(baseDamage(), boltRider(m, xx.c), twistOf(m, 'twBolt', xx.c)),
        ),
      );
    }
  }
  // The Binding's Body line only works inside Elemental Body (5 chi, a Bonus Action, once a fight, three rounds), so it is a play of its own that the
  // engine buys only when the chi is there. Its per-round value is what the line adds over the same Weaver without it; the Twists' free chi in the Body
  // is not counted (it roughly repays the 5 chi).
  const lineOn = body && !!binding && modes.length === 4;
  if (lineOn || (WEAVER.bodyShared && level >= 14)) {
    const blends = modes.filter((m) => m.mix);
    const bodyDelta = (xx: X): V => {
      if (!lineOn) return {};
      const c = xx.c;
      const out: V = {};
      const keep = (ax: AnyAxis, n: number) => {
        out[ax] = Math.max(out[ax] ?? 0, n);
      };
      if (binding === 'harmony') {
        // Harmony Body: a mode for each use, so the Action's bolts carry different Bolt effects (the best few, one each, as far as they hit)
        const riders = modes.map((m) => boltRider(m, c));
        for (const ax of AX) {
          const vals = riders.map((r) => r[ax] ?? 0).sort((p, q) => q - p);
          let sum = 0;
          for (let i = 0; i < Math.min(k.uses, vals.length, WEAVER.harmonyModes); i++)
            sum += vals[i]! * atLeast(k.dist, i + 1) * (i === 0 ? 1 : WEAVER.harmonyStack);
          keep(ax, Math.max(0, sum - vals[0]!));
        }
      } else {
        // Tension / Fusion Body act on each use of a blend: the Action's Bolt or Blast Twist (one per round, the better) plus the Ward Twist (reaction; see `bodyTwistUses`)
        const uses = bodyTwistUses(binding);
        for (const m of blends) {
          const other = mixOf(m.other, m.vessel)!;
          const delta = (use: 'twBolt' | 'twBlast' | 'twWard'): V => {
            const v = m.mix![use](xx);
            if (binding === 'tension') {
              const less = clashAdd(v, clashCost(c) * WEAVER.tensionBodyShare),
                full = clashAdd(v, clashCost(c));
              return AX.reduce<V>(
                (acc, ax) => ({ ...acc, [ax]: Math.max(0, (less[ax] ?? 0) - (full[ax] ?? 0)) }),
                {},
              );
            }
            if (!WEAVER.fusionBodyBoth) return {};
            const o = other[use](xx);
            return AX.reduce<V>(
              (acc, ax) => ({ ...acc, [ax]: Math.min(v[ax] ?? 0, o[ax] ?? 0) }),
              {},
            );
          };
          for (const ax of AX) {
            const act = Math.max(...uses.action.map((u) => delta(u)[ax] ?? 0));
            const rea = Math.max(0, ...uses.reaction.map((u) => delta(u)[ax] ?? 0));
            keep(ax, act + rea);
          }
        }
      }
      return out;
    };
    if (WEAVER.bodyShared) {
      // one purchase: the chassis Body (5 chi) carries the line, the temporary hit points and free Twists for three rounds
      const twists = !b.noTwists && modes.some((m) => m.mix);
      const refund = twists ? WEAVER.bodyTwistRefund * 3 * (boltTwistChi + wardTwistChi) : 0;
      plays.push({
        name: 'Elemental Body',
        lane: 'bonus',
        from: 14,
        chi: Math.max(0, 5 - refund),
        rounds: 3,
        pool: { id: 'body', per: 'encounter', n: () => 1 },
        per: fold((xx) => add(bodyDelta(xx), { defense: (2 * xx.c.level) / 3 })),
      });
    } else
      plays.push({
        name: 'Elemental Body (Binding)',
        lane: 'bonus',
        from: 14,
        chi: 5,
        rounds: 3,
        pool: { id: 'weaver-body', per: 'encounter', n: () => 1 },
        per: fold(bodyDelta),
      });
  }
  // Blast: the mode's Bolt effect rides on the creatures that fail the save
  const blastBase = (c: PCtx) => c.T * saveDamage(7, c.pFail, true);
  const blastRider = (m: Mode, c: PCtx): V => {
    const xx = x(c);
    const r = m.mix ? (m.mix.blastBolt ?? m.mix.bolt)(xx) : pureBolt(m.pure!)(xx);
    return scale(r, Math.min(c.T, 3) * c.pFail);
  };
  for (const m of modes) {
    plays.push(
      mk('action', `Blast (${m.label})`, 1, 5, (xx) =>
        add({ damage: blastBase(xx.c) }, blastRider(m, xx.c)),
      ),
    );
    if (m.mix && !b.noTwists)
      plays.push(
        mk('action', `Blast + Twist (${m.label})`, 1 + twistChi, 5, (xx) =>
          add({ damage: blastBase(xx.c) }, blastRider(m, xx.c), twistOf(m, 'twBlast', xx.c)),
        ),
      );
  }
  // Ward: the plain Elemental Ward with the Deepening defense of the mode's vessel; a Twist on a blend
  const ward = (c: PCtx): V => ({ support: wardSupport(c), defense: wardDefense(c) });
  for (const m of modes) {
    plays.push(
      mk('reaction', `Ward (${m.label})`, 1, 2, (xx) => add(ward(xx.c), featureDefense(m, xx.c))),
    );
    if (m.mix && !b.noTwists)
      plays.push(
        mk('reaction', `Ward + Twist (${m.label})`, 1 + wardTwistChi, 7, (xx) =>
          add(ward(xx.c), featureDefense(m, xx.c), twistOf(m, 'twWard', xx.c)),
        ),
      );
  }
  const wardPlain: Play = {
    name: 'Elemental Ward',
    lane: 'reaction',
    from: 2,
    chi: 1,
    rounds: 1,
    per: fold((xx) => ward(xx.c)),
  };
  const blastPlain: Play = {
    name: 'Blast',
    lane: 'action',
    chi: 1,
    from: 5,
    rounds: 1,
    per: { damage: (c) => blastBase(c) },
  };
  return { plays, ward: wardPlain, blastPlain };
}
