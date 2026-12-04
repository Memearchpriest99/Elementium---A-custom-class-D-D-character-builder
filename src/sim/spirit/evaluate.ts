import {
  SPIRIT_BASE_BUILD,
  SPIRIT_BOTH_BUILD,
  SPIRIT_DARK_BUILD,
  SPIRIT_LIGHT_BUILD,
  elementium,
  factsOf,
  takenAt,
} from '../elementium';
import { durabilityOf, elementiumHp, type Durability } from '../durability';
import { evaluateAxis, type Play } from '../engine';
import { attackOdds } from '../math';
import { partyCtx, type PCtx } from '../party';
import { DAY, DAY_ROUNDS, mainModAt, type ClassResult, type Scenario } from '../scenario';
import { SpiritBuild, SPIRIT } from './rules';
import { Per, Bolts, wardPer } from './helpers';
import { none, spiritKit } from './kit';

// -- evaluation -----------------------------------------------------------------------------------------------------

export interface SpiritResult {
  damage: ClassResult;
  heal: ClassResult;
  support: ClassResult;
  defense: Durability;
  /** at-will rider value of the Aspect this turn: [Dusk damage, Dawn healing]; Eclipse (Twilight at the Apex) has both at once */
  pair: { damage: number; heal: number; both: boolean };
}

export function evaluateSpirit(s: Scenario, b: SpiritBuild | null): SpiritResult {
  const treeSide = b?.tree && b.tree !== 'none' ? b.tree : null;
  const build =
    treeSide === 'light'
      ? SPIRIT_LIGHT_BUILD
      : treeSide === 'dark'
        ? SPIRIT_DARK_BUILD
        : treeSide === 'both'
          ? SPIRIT_BOTH_BUILD
          : SPIRIT_BASE_BUILD;
  const taken = new Set(takenAt(build, s.level));
  const ac = SPIRIT.ac();
  const facts = factsOf(build, s);
  const c: PCtx = { ...partyCtx(s, mainModAt(s.level)), selfAc: ac };
  const res = { kind: 'chi' as const, max: facts.chiMax };
  const base = elementium(build)(s);
  const p = attackOdds(facts.atk, c.tgt.ac, facts.critMin).pHit;
  const bolts: Bolts = {
    anyHit: 1 - (1 - p) ** facts.uses,
    hits: facts.uses * p,
    p,
    uses: facts.uses,
  };
  const kit = b
    ? spiritKit(
        b,
        s.level,
        bolts,
        treeSide ? { has: (id) => taken.has(id) && !SPIRIT.skipNodes.includes(id) } : null,
        base.atWill,
      )
    : none;

  const boltsBase: Play = {
    name: 'Bolts',
    lane: 'action',
    rounds: 1,
    per: { damage: () => base.atWill },
  };
  const riderPlay: Play = {
    name: 'Bolts with riders',
    lane: 'action',
    rounds: 1,
    per: Object.fromEntries(
      (['damage', 'heal', 'support', 'defense'] as const)
        .filter((a) => kit.riders[a])
        .map((a) => [a, (cc: PCtx) => (a === 'damage' ? base.atWill : 0) + kit.riders[a]!(cc)]),
    ) as Per,
  };
  // the plain Elemental Ward with whatever the mastery nodes add; a Ward mix replaces it in the engine
  const ward: Play = {
    name: 'Elemental Ward',
    lane: 'reaction',
    from: 2,
    chi: 1,
    rounds: 1,
    per: wardPer(kit.ward),
  };
  const extraPlays = [riderPlay, ...kit.plays, ...(kit.blast ? [kit.blast] : [])];

  const plain = kit.blastPlain ? [kit.blastPlain] : [];
  const without = evaluateAxis([boltsBase, ...plain], res, c, 'damage');
  const withC = evaluateAxis([boltsBase, ...plain, ...extraPlays], res, c, 'damage');
  // Equilibrium's drain: the Aspect toggle is lost until a short rest, in the fights that follow it before one
  const drain = (axis: 'damage' | 'heal') =>
    s.level >= 15 && b && !b.noEquilibrium
      ? (SPIRIT.drainFights * DAY.rounds * (kit.aspect[axis]?.(c) ?? 0)) / DAY_ROUNDS
      : 0;
  const damage: ClassResult = {
    burst: base.burst + (withC.burst - without.burst),
    nova: base.nova + (withC.nova - without.nova),
    sustained: base.sustained + (withC.sustained - without.sustained) - drain('damage'),
    atWill: base.atWill + (withC.atWill - without.atWill),
  };
  const heal = evaluateAxis([...(kit.ward.heal ? [ward] : []), ...extraPlays], res, c, 'heal');
  heal.sustained = Math.max(0, heal.sustained - drain('heal'));
  const support = evaluateAxis([ward, ...extraPlays], res, c, 'support');

  // durability: the Ward, and one Body play that carries the temporary hit points with the Body nodes
  const chassisBody: Play[] =
    s.level >= 14
      ? [
          {
            name: 'Elemental Body',
            lane: 'bonus',
            from: 14,
            chi: 5,
            rounds: 3,
            pool: { id: 'body', per: 'encounter', n: () => 1 },
            per: { defense: (cc: PCtx) => (2 * cc.level) / 3 + (kit.body.defense?.(cc, 0) ?? 0) },
          },
        ]
      : [];
  const defensePlays: Play[] = [
    ward,
    ...chassisBody,
    ...extraPlays.filter((pl) => pl.name !== 'Elemental Body'),
  ];
  const defense = durabilityOf(ac, elementiumHp(s.level), defensePlays, res, s);

  const dd = kit.aspect.damage?.(c) ?? 0,
    hh = kit.aspect.heal?.(c) ?? 0;
  const both = !!b && s.level >= 15 && b.turning === 'twilight';
  return { damage, heal, support, defense, pair: { damage: dd, heal: hh, both } };
}
