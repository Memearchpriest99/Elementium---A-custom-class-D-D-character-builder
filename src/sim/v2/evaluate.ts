import type { ClassResult, Scenario } from '../scenario';
import { DAY, DAY_ROUNDS, CASTER_DAMAGE_SLOT_SHARE } from '../scenario';
import { enemyHitChance, incoming } from '../party';
import { AXES6, SCORE_LEVELS, type Scores } from './axes';
import { cantripsAt, slotsAt } from './chassis';
import { SAVE_FAIL, SAVE_SHARE, bodyOf, makeContext, type Ctx } from './context';
import { spell5e } from './dataStore';
import { runAxis, type Cast, type CastKind, type Resources } from './engine';
import { evalExpr, type Vars } from './expr';
import { scoreSpell, type SpellCtx } from './spells';
import { spellRuleViolations } from './spellRules';
import { spellRefName, type Build, type Feature, type Rider, type SpellRef } from './spec';

export { VARIABLES } from './context';

/** The four axes the play engine runs; mobility and utility are points added up from features and spells. */
const ENGINE_AXES = ['damage', 'survivability', 'support', 'control'] as const;
type EngineAxis = (typeof ENGINE_AXES)[number];
/** The proportional mitigation (`Feature.cut`) is played like a fifth axis, with the pool shares of survivability. */
type RunAxis = EngineAxis | 'cut';

export interface EvalOpts {
  level: number;
  targets?: number;
  acOffset?: number;
}

export interface EvalResult {
  /** every axis, per round of the day (mobility and utility in points) */
  scores: Scores;
  /** damage detail: burst (round 1), nova (first three rounds), sustained (the day), atWill (nothing spent) */
  damage: ClassResult;
  /** the same detail for the other engine axes (survivability: the absolute damage prevented, restored or absorbed per round) */
  detail: Record<EngineAxis, ClassResult>;
  /** parts of the survivability score (docs/sim-v2.md, "Survivability") */
  survival: {
    /** hit points */
    hp: number;
    ac: number;
    /** hit points per fight round: the pool of one fight */
    hpTerm: number;
    /** damage prevented, absorbed or restored per round (the engine part, after the global ceiling), actual damage units */
    features: number;
    /** share of all incoming damage removed by resistances, AC and save bonuses of features and spells, and by save proficiencies */
    cut: number;
    /** of which the save proficiencies of the chassis */
    saves: number;
    /** enemy hit chance at this armor class over the hit chance at AC 10 */
    acFactor: number;
    /** damage per round of the benchmark enemy this character can last through: (hpTerm + features) / (acFactor x (1 - cut)) */
    ehp: number;
  };
  /** mobility parts */
  mobility: { chassis: number; features: number; spells: number };
  /** utility parts */
  utility: { features: number; spells: number; cantrips: number };
}

const active = <T extends { from: number; until?: number | undefined }>(x: T, level: number) =>
  x.from <= level && (x.until ?? 99) >= level;

/** Slots spent protecting the caster itself (the rest of the day's slots go to allies and enemies). */
export const SELF_SHARE = 0.25;
/**
 * Global ceilings of survivability: a character cannot prevent or restore more than this share of the damage it would take
 * (after its cuts), and the proportional cuts of all sources together cannot exceed `CUT_CEILING`; only absurd stacking gets there.
 */
export const PREVENT_CEILING = 0.9;
export const CUT_CEILING = 0.8;
/** Features that cost the character (Reckless Attack) cannot take more than this share of the damage taken. */
const PENALTY_FLOOR = 0.5;

/** The four axes an engine run plays (the fifth run is `cut`, played with the pool shares of survivability). */
const POOL_AXES: readonly EngineAxis[] = ENGINE_AXES;

/**
 * Pool shares (docs/sim-v2.md, "Pools"). The engine plays each axis alone, so a pool shared by several plays would be spent
 * in full on every axis. A pool whose active features are one play (a single feature, or features that share a `play` name)
 * serves all of that play's axes at once (Rage: damage and resistance in one use). Otherwise the pool is split between the
 * axes where its features have value: axis weight = the largest `poolShare` weight of a feature valued there (default 1),
 * share = weight / sum of the weights of the axes. Returns pool id -> axis -> share.
 */
export function poolShares(feats: Feature[]): Record<string, Partial<Record<EngineAxis, number>>> {
  const byPool = new Map<string, Feature[]>();
  for (const f of feats)
    if (f.pool !== undefined) byPool.set(f.pool, [...(byPool.get(f.pool) ?? []), f]);
  const out: Record<string, Partial<Record<EngineAxis, number>>> = {};
  for (const [id, fs] of byPool) {
    const valued = (f: Feature, a: EngineAxis) =>
      f.per[a] !== undefined || (a === 'survivability' && f.cut !== undefined);
    const plays = new Set(fs.map((f) => f.play ?? f.name));
    const declared = fs.some((f) => f.poolShare !== undefined);
    const weights: Partial<Record<EngineAxis, number>> = {};
    for (const a of POOL_AXES)
      for (const f of fs)
        if (valued(f, a)) weights[a] = Math.max(weights[a] ?? 0, f.poolShare?.[a] ?? 1);
    const total = POOL_AXES.reduce((t, a) => t + (weights[a] ?? 0), 0);
    out[id] = {};
    for (const a of POOL_AXES)
      if (weights[a] !== undefined)
        out[id]![a] = plays.size <= 1 && !declared ? 1 : weights[a]! / total;
  }
  return out;
}

function poolsOf(
  build: Build,
  vars: Vars,
  level: number,
  shares: Record<string, Partial<Record<EngineAxis, number>>>,
  axis: RunAxis,
): Resources['pools'] {
  const out: Resources['pools'] = {};
  const a: EngineAxis = axis === 'cut' ? 'survivability' : axis;
  for (const p of build.resources.pools)
    if (active(p, level))
      out[p.id] = { per: p.per, n: evalExpr(p.n, vars) * (shares[p.id]?.[a] ?? 1) };
  return out;
}

function featureCasts(
  f: Feature,
  axis: RunAxis,
  vars: Vars,
  maxSlot: number,
  slots: number[],
): Cast[] {
  const expr = axis === 'cut' ? f.cut : f.per[axis];
  if (expr === undefined) return [];
  const mk = (slot: number): Cast => ({
    name: f.name,
    lane: f.lane,
    slot,
    ...(f.pool !== undefined ? { pool: f.pool } : {}),
    cost: f.cost ?? 1,
    conc: f.conc ?? false,
    rounds: f.rounds,
    laneRounds: f.laneRounds ?? 1,
    ...(f.maxPerFight !== undefined ? { maxPerFight: f.maxPerFight } : {}),
    ...(f.needs !== undefined ? { needs: f.needs } : {}),
    perRound: evalExpr(expr, { ...vars, slotLevel: slot }),
  });
  if (f.slot === undefined) return [mk(0)];
  const out: Cast[] = [];
  for (let l = f.slot; l <= maxSlot; l++) if ((slots[l - 1] ?? 0) > 0) out.push(mk(l));
  return out;
}

/** Mystic Arcanum: the spell levels a pact build gets one long-rest use of, and the Warlock level that gives each. */
const ARCANUM_FROM: Record<number, number> = { 6: 11, 7: 13, 8: 15, 9: 17 };

/** Every spell the build lists, as the spell-level keyed record of the spec, in list order. */
function listedSpells(build: Build, cantrips: number, level: number) {
  const out: { name: string; level: number; arcanum?: boolean }[] = [];
  const ok = (r: SpellRef) =>
    typeof r === 'string' || ((r.from ?? 1) <= level && (r.until ?? 99) >= level);
  (build.spells['0'] ?? [])
    .filter(ok)
    .slice(0, cantrips)
    .forEach((r) => out.push({ name: spellRefName(r), level: 0 }));
  // free subclass cantrips never count against the cantrips known
  for (const r of (build.spells['0x'] ?? []).filter(ok))
    out.push({ name: spellRefName(r), level: 0 });
  const pact = build.resources.casting?.progression === 'pact';
  for (let l = 1; l <= 9; l++)
    for (const r of (build.spells[String(l)] ?? []).filter(ok)) {
      if (pact && l >= 6) {
        if (level >= (ARCANUM_FROM[l] ?? 99))
          out.push({ name: spellRefName(r), level: l, arcanum: true });
      } else out.push({ name: spellRefName(r), level: l });
    }
  return out;
}

export function evaluate(build: Build, opts: EvalOpts): EvalResult {
  const { level } = opts;
  const scenario: Scenario = { level, targets: opts.targets ?? 1, acOffset: opts.acOffset ?? 0 };
  const casting = build.resources.casting;
  const slotInfo = casting ? slotsAt(casting.progression, level) : { slots: [], pact: false };
  const slots = slotInfo.slots;
  const maxSlot = slots.length;
  const cantrips = casting ? cantripsAt(casting, level) : 0;
  const { body, weapon } = bodyOf(build, level, { cantrips, maxSlot });
  const ctx: Ctx = makeContext({ scenario, body, ...(weapon ? { weapon } : {}) });
  const { vars, c } = ctx;
  const riders: Rider[] = build.riders.filter((r) => active(r, level));
  const spellCtx: SpellCtx = { vars, riders };

  const feats = build.features.filter((f) => active(f, level));
  const shares = poolShares(feats);
  const baseRes = {
    slots,
    pact: slotInfo.pact,
    recovery: casting?.recovery ? evalExpr(casting.recovery, vars) : 0,
  };
  const spells = listedSpells(build, cantrips, level).map((s) => ({
    ...s,
    spell: spell5e(s.name),
  }));
  const arcanumLevels = [...new Set(spells.filter((s) => s.arcanum).map((s) => s.level))];
  const resFor = (axis: RunAxis): Resources => {
    const pools = poolsOf(build, vars, level, shares, axis);
    // Mystic Arcanum: one use of each level per long rest
    for (const l of arcanumLevels) pools[`arcanum-${l}`] = { per: 'long', n: 1 };
    return { ...baseRes, pools };
  };
  const defaultAction: CastKind | undefined = weapon ? 'attack' : maxSlot > 0 ? 'spell' : undefined;
  /** the axes a spell has value on (an Arcanum use is split between them) */
  const arcanumAxes = new Map<string, number>();
  for (const { spell, level: sl, arcanum } of spells) {
    if (!arcanum) continue;
    const v = scoreSpell(spell, sl, spellCtx);
    arcanumAxes.set(
      spell.name,
      Math.max(
        1,
        ENGINE_AXES.filter((a) => v.per[a] > 0 || (a === 'survivability' && v.cut > 0)).length,
      ),
    );
  }

  const castsFor = (axis: RunAxis, maxed = false): Cast[] => {
    const out: Cast[] = [];
    if (axis === 'damage' && weapon)
      out.push({
        name: 'Attack',
        lane: 'action',
        slot: 0,
        cost: 1,
        conc: false,
        rounds: 1,
        laneRounds: 1,
        kind: 'attack',
        perRound: vars['action']!,
      });
    for (const f of feats) out.push(...featureCasts(f, axis, vars, maxSlot, slots));
    const spellAxis: EngineAxis = axis === 'cut' ? 'survivability' : axis;
    for (const { spell, level: sl, arcanum } of spells) {
      const from = Math.max(1, sl);
      const levels = arcanum
        ? [sl]
        : sl === 0
          ? [0]
          : range(from, maxSlot).filter((l) => (slots[l - 1] ?? 0) > 0);
      if (!arcanum && sl > 0 && (slots[maxSlot - 1] === undefined || sl > maxSlot)) continue;
      for (const l of levels) {
        const v = scoreSpell(spell, l, maxed ? { ...spellCtx, maxed } : spellCtx);
        if (v.lane === null) continue;
        const perRound = axis === 'cut' ? v.cut : v.per[spellAxis];
        if (perRound === 0) continue;
        out.push({
          name: spell.name,
          lane: v.daily ? 'free' : v.lane,
          slot: v.daily || sl === 0 || arcanum ? 0 : l,
          // the one Arcanum use is split between the axes the spell has value on
          ...(arcanum
            ? { pool: `arcanum-${sl}`, cost: arcanumAxes.get(spell.name)! }
            : { cost: 1 }),
          conc: v.daily ? false : v.conc,
          rounds: v.daily ? 1 : v.rounds[spellAxis],
          laneRounds: v.daily ? 1 : v.laneRounds,
          kind: 'spell',
          perRound,
        });
      }
    }
    return out;
  };

  const detail = {} as Record<EngineAxis, ClassResult>;
  for (const axis of ENGINE_AXES)
    detail[axis] = runAxis(
      castsFor(axis),
      resFor(axis),
      axis === 'survivability' ? SELF_SHARE : CASTER_DAMAGE_SLOT_SHARE,
      defaultAction,
    );
  const cutRun = runAxis(castsFor('cut'), resFor('cut'), SELF_SHARE, defaultAction);

  // -- damage extras: Quickened Spell (burst), Overchannel
  const dmg = { ...detail.damage };
  if (casting?.quicken !== undefined && level >= casting.quicken && maxSlot > 0)
    dmg.burst += dmg.atWill;
  if (casting?.maximize && level >= casting.maximize.from) {
    const best = (l: number, maxed: boolean) =>
      Math.max(
        0,
        ...spells
          .filter((s) => s.level > 0 && s.level <= l && !s.arcanum)
          .map((s) => {
            const v = scoreSpell(s.spell, l, maxed ? { ...spellCtx, maxed } : spellCtx);
            return v.lane === null ? 0 : v.per.damage * v.rounds.damage;
          }),
      );
    const usable = range(1, Math.min(maxSlot, casting.maximize.maxSlot)).filter(
      (l) => (slots[l - 1] ?? 0) > 0,
    );
    if (usable.length > 0) {
      const gain = Math.max(...usable.map((l) => best(l, true) - best(l, false)));
      const top = usable[usable.length - 1]!;
      dmg.burst = Math.max(dmg.burst, best(top, true));
      dmg.nova += gain / DAY.rounds;
      dmg.sustained += gain / DAY_ROUNDS;
    }
  }
  detail.damage = dmg;

  // -- survivability: an effective-hit-point measure (docs/sim-v2.md, "Survivability")
  //    Reference: a character with AC 10 and nothing else lasts hp / fightRounds damage per round of the benchmark enemy.
  //    Armor class and the proportional cuts multiply that, features that prevent or restore damage add to it.
  const ac = body.ac;
  const acFactor = enemyHitChance(c, ac) / enemyHitChance(c, 10);
  const savesCut = ((build.chassis.saves.length / 6) * (c.prof / 20) * SAVE_SHARE) / SAVE_FAIL;
  const cut = Math.min(CUT_CEILING, Math.max(0, cutRun.sustained + savesCut));
  const hpTerm = body.hp / DAY.rounds;
  const taken = incoming(c, ac) * (1 - cut); // damage per round after the cuts, before prevention
  const features = Math.min(
    PREVENT_CEILING * taken,
    Math.max(-PENALTY_FLOOR * taken, detail.survivability.sustained),
  );
  const ehp = (hpTerm + features) / (acFactor * (1 - cut));

  // -- mobility: chassis speed, features, spells
  const mobChassis = (body.speed - 30) / 10;
  const staticOf = (axis: 'mobility' | 'utility') =>
    feats.reduce((a, f) => (f.per[axis] ? a + evalExpr(f.per[axis]!, vars) : a), 0);
  const slotsAtOrAbove = (l: number) => slots.slice(Math.max(0, l - 1)).reduce((a, b) => a + b, 0);
  const avail = (l: number) => (l === 0 ? 1 : Math.min(1, slotsAtOrAbove(l) / DAY.encounters));
  const mobSpells = (() => {
    let sum = 0;
    for (let l = 0; l <= 9; l++) {
      const here = spells.filter((s) => s.level === l);
      if (here.length === 0 || (l > 0 && maxSlot < l && !here.some((s) => s.arcanum))) continue;
      const best = Math.max(
        0,
        ...here.map((s) => scoreSpell(s.spell, Math.max(1, l), spellCtx).per.mobility),
      );
      sum += best * (here.some((s) => s.arcanum) ? 1 / DAY.encounters : avail(l));
    }
    return sum;
  })();
  const mobFeatures = staticOf('mobility');

  // -- utility: features, spells, cantrips
  let utilSpells = 0;
  let utilCantrips = 0;
  for (let l = 0; l <= 9; l++) {
    const here = spells
      .filter((s) => s.level === l && (l === 0 || maxSlot >= l || s.arcanum))
      .map((s) => ({
        s,
        pts:
          scoreSpell(s.spell, Math.max(1, l), spellCtx).per.utility *
          (s.arcanum ? 1 / DAY.encounters : 1),
      }))
      .filter((x) => x.pts > 0);
    if (l === 0) {
      utilCantrips += here.length * 0.5;
      continue;
    }
    const rituals = here.filter((x) => x.s.spell.ritual);
    const rest = here
      .filter((x) => !x.s.spell.ritual)
      .sort((a, b) => b.pts - a.pts)
      .slice(
        0,
        Math.max(0, Math.floor(slotsAtOrAbove(l))) + here.filter((x) => x.s.arcanum).length,
      );
    utilSpells += [...rituals, ...rest].reduce((a, x) => a + x.pts, 0);
  }
  const utilFeatures = staticOf('utility');

  const scores: Scores = {
    damage: dmg.sustained,
    survivability: ehp,
    support: detail.support.sustained,
    control: detail.control.sustained,
    mobility: mobChassis + mobFeatures + mobSpells,
    utility: utilFeatures + utilSpells + utilCantrips,
  };
  return {
    scores,
    damage: dmg,
    detail,
    survival: { hp: body.hp, ac, hpTerm, features, cut, saves: savesCut, acFactor, ehp },
    mobility: { chassis: mobChassis, features: mobFeatures, spells: mobSpells },
    utility: { features: utilFeatures, spells: utilSpells, cantrips: utilCantrips },
  };
}

const range = (a: number, b: number) =>
  b < a ? [] : Array.from({ length: b - a + 1 }, (_, i) => a + i);

/**
 * Fails loudly on anything a build spec can get wrong: an unknown variable or function in any expression, an unknown spell
 * name, a spell listed under the wrong level, a feature that names a missing pool, a slot feature on a build without slots,
 * and the spell-list rules (`spellRules.ts`: counts against the class table, duplicates, class or subclass list).
 * Evaluates the whole build at every scored level for 1 and 3 targets; throws one Error listing every problem.
 */
export function assertBuild(build: Build, opts: { spellRules?: boolean } = {}): void {
  const problems: string[] = [];
  const push = (m: string) => {
    if (!problems.includes(m)) problems.push(m);
  };
  const pact = build.resources.casting?.progression === 'pact';
  for (const [key, names] of Object.entries(build.spells))
    for (const ref of names) {
      const name = spellRefName(ref);
      try {
        const s = spell5e(name);
        if (s.level !== Number(key[0]))
          push(`spell "${name}" is level ${s.level} but listed under "${key}"`);
        if (key === '0x' && s.level !== 0) push(`"0x" holds cantrips only: "${name}"`);
        if (
          s.level >= 6 &&
          build.resources.casting &&
          !pact &&
          build.resources.casting.progression !== 'full'
        )
          push(`spell "${name}" is level ${s.level}: this progression has no such slot`);
      } catch (e) {
        push((e as Error).message);
      }
    }
  const poolIds = new Set(build.resources.pools.map((p) => p.id));
  for (const f of build.features) {
    if (f.pool !== undefined && !poolIds.has(f.pool))
      push(`feature "${f.name}": unknown pool "${f.pool}"`);
    if (f.slot !== undefined && !build.resources.casting)
      push(`feature "${f.name}": uses a slot but the build has no casting`);
    if (Object.keys(f.per).length === 0 && f.cut === undefined)
      push(`feature "${f.name}": empty per`);
    if (f.poolShare !== undefined && f.pool === undefined)
      push(`feature "${f.name}": poolShare without a pool`);
  }
  if (build.resources.casting && Object.keys(build.spells).length === 0)
    push('casting build without a spell list');
  if (opts.spellRules !== false && build.resources.casting)
    for (const m of spellRuleViolations(build)) push(m);
  if (problems.length === 0)
    for (const level of SCORE_LEVELS)
      for (const targets of [1, 3]) {
        try {
          evaluate(build, { level, targets });
        } catch (e) {
          push(`level ${level}, ${targets} target(s): ${(e as Error).message}`);
        }
      }
  if (problems.length > 0)
    throw new Error(`build "${build.id}" is invalid:\n  ${problems.join('\n  ')}`);
}

export const emptyScores = (): Scores => Object.fromEntries(AXES6.map((a) => [a, 0])) as Scores;
