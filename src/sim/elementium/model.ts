import { loadGameData } from '../../data';
import { atLeast, attackOdds, failChance, hitDistribution, saveDamage, type Dice } from '../math';
import {
  DAY,
  DAY_ROUNDS,
  WINDOWS,
  mainModAt,
  profAt,
  targetAt,
  type ClassModel,
  type Scenario,
} from '../scenario';
import { takenAt, type ElBuild } from './builds';
import { TUNING, dice } from './tuning';

const DATA = loadGameData();

// ---------------------------------------------------------------------------------------------------------------
// Context: everything a level, a build and a scenario fix before any round is played.

interface Ctx {
  b: ElBuild;
  level: number;
  prof: number;
  atk: number;
  chiMax: number;
  /** Bolts or Bends one Action of Elemental Bending allows (1, 3 from L5, 4 from L11). */
  uses: number;
  T: number;
  ac: number;
  critMin: number;
  pFail: number;
  has: (id: string) => boolean;
  blast: Dice;
  body: boolean;
  /** most Blasts one Action can include (the class allows one) */
  blastCap: number;
  /** The summoned helper that attacks as a bonus action: the Blade swarm or the Heartwood Beast(s). */
  minion: null | {
    count: number;
    die: number;
    flat: number;
    adv: boolean;
    persists: boolean;
    /** can be destroyed and must be summoned again with an Action */ fragile: boolean;
  };
  /** Archivist Imprint: extra damage equal to proficiency bonus on every hit against the studied creature type. */
  archivist: boolean;
}
function context(b: ElBuild, s: Scenario): Ctx {
  const level = s.level,
    prof = profAt(level),
    mainMod = mainModAt(level);
  const taken = new Set(takenAt(b, level));
  const has = (id: string) => taken.has(id);
  let chiBonus = 0,
    atkBonus = 0;
  for (const id of taken)
    for (const e of DATA.abilities[id]?.effects ?? []) {
      if (e.stat === 'chiMax') chiBonus += e.add;
      if (e.stat === 'boltAttack') atkBonus += e.add;
    }
  const t = targetAt(level, s.acOffset);
  const dc = 8 + prof + mainMod + (has('inner-r2-06') ? 1 : 0);

  let minion: Ctx['minion'] = null;
  if (b.blade && level >= 3) {
    // Blade Swarm: half-proficiency blades, d4 (the Cleaver Imprint, level 10 with the Rite done, makes it a d6), persistent from the Apex.
    const step = b.blade.imprint === 'cleaver' && level >= 10 ? 2 : 0;
    minion = {
      count: TUNING.blade.count(prof),
      die: (TUNING.blade.base(level) + step + 1) / 2,
      flat: 0,
      adv: false,
      persists: level >= 15,
      fragile: false,
    };
  }
  if (b.beast && level >= 3) {
    // Heartwood Beast: 1d8 + main modifier per hit, two attacks from Feral Wisdom (L7); Wolf (L10): advantage, and a second beast at the Apex (L15).
    const wolf = b.beast.imprint === 'wolf' && level >= 10;
    const beasts = wolf && level >= 15 ? 2 : 1;
    const each = level >= 7 ? 2 : 1;
    minion = {
      count: each + (beasts > 1 ? TUNING.secondBeastAttacks : 0),
      die: 4.5,
      flat: mainMod,
      adv: wolf,
      persists: level >= 15,
      fragile: true,
    };
  }
  return {
    b,
    level,
    prof,
    atk: prof + mainMod + atkBonus,
    chiMax: level + prof + chiBonus,
    uses: level >= 11 ? 4 : level >= 5 ? 3 : 1,
    T: s.targets,
    ac: t.ac,
    critMin: has('outer-fire-damage-a') ? 19 : 20,
    pFail: failChance(dc, t.saveBonus),
    has,
    blast: dice(has('outer-fire-damage-d') ? 3 : 2, 6),
    body: level >= 14 && TUNING.bodyEnabled,
    blastCap: s.blastCap ?? 1,
    minion,
    archivist: !!b.archivist && level >= 10,
  };
}

// ---------------------------------------------------------------------------------------------------------------
// One round, in expectation.

interface Dot {
  dmg: number;
  /** chance it is active on a creature */ p: number;
  /** ticks left (Infinity = until doused) */ left: number;
}
interface State {
  body: boolean;
  swarm: boolean;
  /** Rising Tide is active */ tide: boolean;
  dots: Record<string, Dot>;
}
type Special =
  | 'overheat'
  | 'meteor'
  | 'razor'
  | 'cataclysm'
  | 'seed'
  | 'overgrowth'
  | 'tide'
  | 'maelstrom'
  | 'avalanche'
  | 'tornado'
  | 'lightning';
interface Plan {
  body?: boolean;
  summon?: boolean;
  bonus: 'bolt' | 'minion' | 'none';
  /** Forged Volley (metal mastery): one more bolt for 2 chi when Bending as an Action */
  volley?: boolean;
  blasts: number;
  special?: Special;
}
interface Round {
  damage: number;
  spent: number;
  refund: number;
}

const SPECIAL_NODE: Record<Special, string> = {
  overheat: 'element-fire-flame-2',
  meteor: 'element-fire-flame-3',
  razor: 'element-metal-blade-3',
  cataclysm: 'outer-fire-damage-g',
  seed: 'element-wood-tree-2',
  overgrowth: 'element-wood-tree-3',
  tide: 'element-water-wave-2',
  maelstrom: 'element-water-wave-3',
  avalanche: 'element-earth-mountain-3',
  tornado: 'element-air-wind-3',
  lightning: 'element-air-wind-2',
};
const freshState = (c: Ctx): State => ({
  body: false,
  swarm: !!c.minion?.persists,
  tide: false,
  dots: {},
});

/** Apply an effect to a creature's dot, refreshing rather than stacking. */
function addDot(st: State, key: string, dmg: number, pApply: number, left: number) {
  const old = st.dots[key];
  const p = old ? 1 - (1 - old.p) * (1 - pApply) : pApply;
  st.dots[key] = { dmg, p, left };
}

/** Expected damage of a batch of bolts (and any Blasts among the Action's uses) taken in one turn. */
function boltTurn(
  c: Ctx,
  st: State,
  o: { actionBolts: number; blasts: number; extraBolts: number; maxed: boolean },
): Round {
  const bolts = o.actionBolts - o.blasts + o.extraBolts;
  let damage = 0,
    spent = 0,
    refund = 0;
  const first = attackOdds(c.atk, c.ac, c.critMin);
  // Unbalancing Bolt: the first bolt that hits lowers the target's AC by 2 for the rest of the turn.
  const sub = c.has('outer-metal-control-a') ? attackOdds(c.atk, c.ac - 2, c.critMin) : first;
  const pSub = first.pHit * sub.pHit + (1 - first.pHit) * first.pHit;
  const ps = Array.from({ length: Math.max(0, bolts) }, (_, i) => (i === 0 ? first.pHit : pSub));
  // Seeking Bolts: once per turn a missed bolt can be rerolled.
  if (c.has('element-ring-metal-1') && ps.length > 0)
    ps[ps.length - 1] = ps[ps.length - 1]! + (1 - ps[ps.length - 1]!) * first.pHit;
  const crit = first.pCrit / first.pHit;
  const mult = 1 + crit;

  const base = dice(1, 8);
  const pick = (d: Dice) => (o.maxed ? d.max : d.avg);
  const per = pick(base);
  const dist = hitDistribution(ps);
  const P1 = atLeast(dist, 1);
  const hits = ps.reduce((a, b) => a + b, 0);

  damage += hits * per * mult;
  if (c.archivist) damage += (TUNING.archivistPerTurn ? P1 : hits) * c.prof; // Archivist: the studied creature type takes proficiency bonus extra
  // Elemental Body: proficiency bonus on the first bolt that hits each turn.
  const body = st.body ? c.prof * P1 : 0;
  damage += body;
  if (c.has('outer-fire-damage-b')) damage += pick(TUNING.searing) * mult * P1;
  if (c.has('inner-r2-04')) damage += 2 * P1;
  if (c.has('element-earth-mountain-1')) damage += pick(dice(2, 8)) * mult * P1; // Mountain Hammer: the first bolt that hits deals 2d8 more
  if (c.has('element-fire-flame-1') && c.T >= 2)
    damage += (per * mult + (st.body ? c.prof : 0) + pick(TUNING.searing)) * P1 * 0.5; // flames leap to a second creature
  if (c.has('element-ring-fire-1'))
    damage += P1 * Math.ceil(c.prof * TUNING.cinderShare) * (c.T - 1); // Cinder Bolts splash the clump
  // Conductive Bolts: each bolt that follows a hit takes the proficiency bonus from the cold damage it already dealt
  // Chain Lightning: once per turn the lightning arcs to up to two other creatures near the target for the same damage
  if (c.has('element-air-wind-0') && c.T >= 2)
    damage +=
      (per * mult + (c.has('outer-fire-damage-b') ? pick(TUNING.searing) * mult : 0)) *
      Math.min(2, c.T - 1) *
      P1;
  if (c.has('element-ring-water-1')) damage += c.prof * Math.max(0, hits - P1);
  // Rising Tide: every bolt that hits deals 2d8 more cold damage, half of it to creatures near the target
  if (st.tide) damage += hits * (9 * mult + (c.T - 1) * 4.5);
  if (c.has('element-ring-wood-1') && P1 > 0) addDot(st, 'thorns', 3.5, P1, Infinity); // Thorn Bolts: 1d6 poison each turn
  if (c.has('element-fire-flame-0') && P1 > 0)
    addDot(st, 'inferno', TUNING.infernoDmg * c.T, P1 * c.pFail, Infinity);

  if (o.blasts > 0) {
    const perTarget = saveDamage(c.blast.avg + (c.archivist ? c.prof : 0), c.pFail, true);
    damage += o.blasts * c.T * perTarget;
    spent += st.body ? 0 : o.blasts;
    const anyFail = 1 - (1 - c.pFail) ** (o.blasts * c.T);
    if (c.has('element-fire-flame-4')) {
      addDot(
        st,
        'aftermath',
        TUNING.aftermathMult * c.level * c.T,
        1 - (1 - c.pFail) ** o.blasts,
        2,
      );
      refund += o.blasts * Math.min(TUNING.refundCap, c.T * c.pFail);
    }
    if (c.has('element-ring-metal-3')) addDot(st, 'shrapnel', 3.5 * c.T, anyFail, 1);
    if (c.has('element-earth-mountain-4')) damage += o.blasts * c.T * c.pFail * 10.5; // Sinkhole: failing creatures take 3d6
    if (c.has('element-air-wind-4')) damage += o.blasts * c.T * c.pFail * 9; // Thunderclap: failing creatures take 2d8 more
    if (c.has('element-water-wave-4')) damage += o.blasts * c.T * c.pFail * 9; // Absolute Zero: failing creatures take 2d8 more cold damage
  }
  return { damage, spent, refund };
}

function minionTurn(c: Ctx, unbalanced: number): number {
  const m = c.minion;
  if (!m) return 0;
  const o = attackOdds(c.atk, c.ac, 20, m.adv),
    o2 = attackOdds(c.atk, c.ac - 2, 20, m.adv);
  const p = c.has('outer-metal-control-a')
    ? unbalanced * o2.pHit + (1 - unbalanced) * o.pHit
    : o.pHit;
  return m.count * (p * (m.die + m.flat) + o.pCrit * m.die);
}

/** Plays one round and updates the state. Damage includes the damage over time that ticks at the start of it. */
function playRound(c: Ctx, st: State, plan: Plan): Round {
  let damage = 0,
    spent = 0,
    refund = 0;
  for (const dot of Object.values(st.dots)) {
    if (dot.left <= 0) continue;
    damage += dot.p * dot.dmg;
    dot.left -= 1;
  }
  if (plan.special === 'tide') {
    spent += 3;
    st.tide = true;
  }
  if (plan.body && c.body && !st.body) {
    st.body = true;
    spent += 5;
    if (c.has('element-wood-tree-8')) addDot(st, 'grove', 4.5 * c.T, 1, Infinity); // Elder Grove: 1d8 to enemies that start their turn in the thicket
  }

  if (plan.summon && c.minion) {
    spent += st.body ? 0 : 2;
    st.swarm = true;
  } else if (
    plan.special &&
    plan.special !== 'seed' &&
    plan.special !== 'tide' &&
    plan.special !== 'lightning'
  ) {
    const pf = c.pFail;
    if (plan.special === 'meteor') {
      damage += c.T * saveDamage(56, pf, true);
      spent += 5;
    }
    if (plan.special === 'razor') {
      damage += c.T * saveDamage(36, pf, true);
      spent += 3;
      addDot(st, 'bleed', 5 * c.T, pf, Infinity);
    }
    if (plan.special === 'cataclysm') {
      damage += c.T * saveDamage(18, pf, true);
      spent += 3;
      addDot(st, 'cata', 3.5 * c.T, pf, Infinity);
    }
    if (plan.special === 'tornado') {
      damage += c.T * saveDamage(35, pf, true);
      spent += 5;
    } // 5d6 lightning and 5d6 thunder
    if (plan.special === 'avalanche') {
      damage += c.T * saveDamage(33, pf, true);
      spent += 5;
    } // 6d10 in a 30-foot cube
    if (plan.special === 'maelstrom') {
      spent += 5;
      addDot(st, 'maelstrom', c.T * saveDamage(18, pf, true), 1, Infinity);
    } // 4d8 to creatures that start their turn in it
    if (plan.special === 'overgrowth') {
      spent += 5;
      addDot(st, 'overgrowth', 14 * c.T, pf, Infinity);
    } // restrained creatures take 4d6 each turn
    if (plan.special === 'overheat') {
      const r = boltTurn(c, st, { actionBolts: c.uses, blasts: 0, extraBolts: 0, maxed: true });
      damage += r.damage;
    }
  } else {
    const blasts = c.level >= 5 ? Math.min(plan.blasts, c.uses, c.blastCap) : 0;
    const extra = plan.bonus === 'bolt' ? 1 : 0;
    const bonusCost = c.level < TUNING.freeBonusBoltBelow ? 0 : 1;
    const volley = !!plan.volley && c.has('element-metal-blade-1') ? 1 : 0;
    const r = boltTurn(c, st, {
      actionBolts: c.uses,
      blasts,
      extraBolts: extra + volley,
      maxed: false,
    });
    damage += r.damage;
    spent += r.spent + extra * bonusCost + volley * 2;
    refund += r.refund;
    // Seed of Ruin: planted by a hitting bolt, 6d6 poison (Constitution save for half) at the start of its next turn
    // Lightning Strike: the bolt that hits deals 6d8 more lightning damage (once per short rest)
    if (plan.special === 'lightning')
      damage += 27 * (1 - (1 - attackOdds(c.atk, c.ac, c.critMin).pHit) ** c.uses);
    if (plan.special === 'seed')
      addDot(
        st,
        'seed',
        saveDamage(21, c.pFail, true),
        1 - (1 - attackOdds(c.atk, c.ac, c.critMin).pHit) ** c.uses,
        1,
      );
  }
  if (
    plan.bonus === 'bolt' &&
    ((plan.special &&
      plan.special !== 'seed' &&
      plan.special !== 'tide' &&
      plan.special !== 'lightning') ||
      plan.summon)
  ) {
    // the action was not Bolts, so the bonus bolt is the only bolt this turn
    const r = boltTurn(c, st, { actionBolts: 0, blasts: 0, extraBolts: 1, maxed: false });
    damage += r.damage;
    spent += c.level < TUNING.freeBonusBoltBelow ? 0 : 1;
  }
  if (plan.bonus === 'minion' && st.swarm) damage += minionTurn(c, 0.6);
  return { damage, spent, refund };
}

// ---------------------------------------------------------------------------------------------------------------
// Encounter scripts.

export interface Script {
  body: boolean;
  summon: boolean;
  bonusBolts: boolean;
  blasts: boolean;
  special: Special | null;
}
const ROUNDS = DAY.rounds;

function scriptsFor(c: Ctx): Script[] {
  const out: Script[] = [];
  const specials: (Special | null)[] = [
    null,
    ...(Object.keys(SPECIAL_NODE) as Special[]).filter((k) => c.has(SPECIAL_NODE[k])),
  ];
  for (const body of c.body ? [false, true] : [false])
    for (const summon of c.minion && !c.minion.persists ? [false, true] : [false])
      for (const bonusBolts of [false, true])
        for (const blasts of c.level >= 5 ? [false, true] : [false])
          for (const special of specials) out.push({ body, summon, bonusBolts, blasts, special });
  return out;
}

/** Plays a whole encounter of three rounds with a script. Specials go in round 2, after Body and the swarm are up. */
function runEncounter(
  c: Ctx,
  sc: Script,
  downed: boolean,
): { damage: number; spent: number; refund: number; perRound: number[] } {
  const st = freshState(c);
  if (downed) st.swarm = false; // the persistent beast was destroyed last fight
  let damage = 0,
    spent = 0,
    refund = 0;
  const perRound: number[] = [];
  const blastsPerAction = sc.blasts ? Math.min(c.uses, c.blastCap) : 0;
  const summon = sc.summon || downed;
  for (let r = 1; r <= ROUNDS; r++) {
    const plan: Plan = { bonus: 'none', blasts: blastsPerAction };
    if (r === 1 && sc.body) plan.body = true;
    if (r === 1 && summon) plan.summon = true;
    if (r === 2 && sc.special) plan.special = sc.special;
    plan.bonus =
      r === 1 && sc.body
        ? 'none'
        : st.swarm || (r === 1 && summon)
          ? 'minion'
          : sc.bonusBolts
            ? 'bolt'
            : 'none';
    plan.volley = sc.bonusBolts;
    if (r === 2 && sc.special === 'tide') plan.bonus = 'none'; // Rising Tide takes the bonus action
    // a bonus bolt beside the helper is impossible: one bonus action per turn
    const round = playRound(c, st, plan);
    perRound.push(round.damage);
    damage += round.damage;
    spent += round.spent;
    refund += round.refund;
  }
  return { damage, spent, refund, perRound };
}

/** An encounter in expectation: a persistent, destructible beast is gone in a fraction of fights and must be summoned again. */
function playEncounter(
  c: Ctx,
  sc: Script,
): { damage: number; spent: number; refund: number; perRound: number[] } {
  const p = c.minion?.persists && c.minion.fragile ? TUNING.beastDownPerFight : 0;
  const up = runEncounter(c, sc, false);
  if (p === 0) return up;
  const down = runEncounter(c, sc, true);
  const mix = (x: number, y: number) => (1 - p) * x + p * y;
  return {
    damage: mix(up.damage, down.damage),
    spent: mix(up.spent, down.spent),
    refund: mix(up.refund, down.refund),
    perRound: up.perRound.map((x, i) => mix(x, down.perRound[i]!)),
  };
}

/** Net chi an encounter costs: what it spends minus what Searing Aftermath gives back (never negative). */
const netChi = (e: { spent: number; refund: number }) => Math.max(0, e.spent - e.refund);

// ---------------------------------------------------------------------------------------------------------------
// The three questions.

function burstOf(c: Ctx): number {
  let best = 0;
  const specials: (Special | undefined)[] = [
    undefined,
    ...(Object.keys(SPECIAL_NODE) as Special[]).filter((k) => c.has(SPECIAL_NODE[k])),
  ];
  for (const body of c.body ? [false, true] : [false])
    for (const summon of c.minion && !c.minion.persists ? [false, true] : [false])
      for (const bonus of ['none', 'bolt', 'minion'] as const)
        for (let blasts = 0; blasts <= (c.level >= 5 ? Math.min(c.uses, c.blastCap) : 0); blasts++)
          for (const special of specials) {
            if (summon && (special || blasts)) continue;
            if (body && bonus !== 'none') continue;
            if (bonus === 'minion' && !(c.minion && (c.minion.persists || summon))) continue;
            const st = freshState(c);
            const r = playRound(c, st, {
              body,
              summon,
              bonus,
              blasts,
              special,
              volley: bonus === 'bolt',
            });
            if (r.spent - r.refund > c.chiMax) continue;
            best = Math.max(best, r.damage);
          }
  return best;
}

function novaOf(c: Ctx): number {
  let best = 0;
  for (const sc of scriptsFor(c)) {
    const e = playEncounter(c, sc);
    if (e.spent - e.refund > c.chiMax) continue;
    best = Math.max(best, e.damage);
  }
  return best / ROUNDS;
}

/**
 * Sustained damage over the day. Each encounter picks one script; the day's chi (maximum plus the once-per-day
 * short-rest top-up to half) is shared out between six encounters by dynamic programming so the best total wins.
 * Once-per-short-rest specials get three uses a day, Meteor Strike one.
 */
function sustainedOf(c: Ctx): number {
  const STEP = 0.25;
  const dayChi = c.chiMax + Math.ceil(c.chiMax / 2);
  const B = Math.round(dayChi / STEP);
  const LIMITED = [
    'overheat',
    'razor',
    'meteor',
    'seed',
    'overgrowth',
    'tide',
    'maelstrom',
    'avalanche',
    'tornado',
    'lightning',
  ] as const;
  const limit: Record<(typeof LIMITED)[number], number> = {
    overheat: TUNING.overheatUses,
    razor: WINDOWS,
    meteor: 1,
    seed: 1,
    overgrowth: 1,
    tide: 1,
    maelstrom: 1,
    avalanche: 1,
    tornado: 1,
    lightning: WINDOWS,
  };
  type Cand = { dmg: number; cost: number; special: Special | null };
  const raw: Cand[] = scriptsFor(c).map((sc) => {
    const e = playEncounter(c, sc);
    return { dmg: e.damage, cost: Math.round(netChi(e) / STEP), special: sc.special };
  });
  // keep the cheapest-per-damage frontier for each special so the search stays small
  const frontier: Cand[] = [];
  for (const sp of [null, ...(Object.keys(SPECIAL_NODE) as Special[])]) {
    const list = raw
      .filter((x) => x.special === sp)
      .sort((a, b) => a.cost - b.cost || b.dmg - a.dmg);
    let top = -1;
    for (const x of list)
      if (x.dmg > top) {
        frontier.push(x);
        top = x.dmg;
      }
  }
  // state: uses of each limited special (radix 4) and chi bought so far; the encounter count is the loop
  const R = 4;
  const key = (uses: number[], chi: number) =>
    uses.reduce((a, u, i) => a + u * R ** i, 0) * (B + 1) + chi;
  let dp = new Map<number, number>([[key([0, 0, 0, 0, 0, 0, 0, 0, 0, 0], 0), 0]]);
  for (let e = 0; e < DAY.encounters; e++) {
    const next = new Map<number, number>();
    for (const [k0, v] of dp) {
      const chi = k0 % (B + 1);
      let rest = Math.floor(k0 / (B + 1));
      const uses = LIMITED.map(() => {
        const u = rest % R;
        rest = Math.floor(rest / R);
        return u;
      });
      for (const cand of frontier) {
        const nchi = chi + cand.cost;
        if (nchi > B) continue;
        const nu = [...uses];
        const idx = LIMITED.indexOf(cand.special as (typeof LIMITED)[number]);
        if (idx >= 0) {
          nu[idx]!++;
          if (nu[idx]! > limit[LIMITED[idx]!]) continue;
        }
        const nk = key(nu, nchi);
        const val = v + cand.dmg;
        if ((next.get(nk) ?? -1) < val) next.set(nk, val);
      }
    }
    dp = next;
  }
  let best = 0;
  for (const v of dp.values()) best = Math.max(best, v);
  return best / DAY_ROUNDS;
}

/** Expected damage per round with no chi spent: just the free bolts (and the free fire from Inferno Bolts). */
function atWillOf(c: Ctx): number {
  const e = playEncounter(c, {
    body: false,
    summon: false,
    bonusBolts: c.level < TUNING.freeBonusBoltBelow,
    blasts: false,
    special: null,
  });
  return e.damage / ROUNDS;
}

export const elementium =
  (b: ElBuild): ClassModel =>
  (s) => {
    const c = context(b, s);
    return { burst: burstOf(c), nova: novaOf(c), sustained: sustainedOf(c), atWill: atWillOf(c) };
  };

/** Exposed for tests: the context facts a build gets at a level (attack bonus, chi, bolts per action). */
export const factsOf = (b: ElBuild, s: Scenario) => {
  const c = context(b, s);
  return {
    atk: c.atk,
    chiMax: c.chiMax,
    uses: c.uses,
    critMin: c.critMin,
    ac: c.ac,
    minion: c.minion,
  };
};
