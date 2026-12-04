import { WEAVER_BASE_BUILD, elementium, factsOf } from '../elementium';
import { durabilityOf, elementiumHp, type Durability } from '../durability';
import { evaluateAxis, type Play } from '../engine';
import { attackOdds, hitDistribution, saveDamage } from '../math';
import { partyCtx, type PCtx } from '../party';
import { wardSupport, wardDefense } from '../primitives';
import { mainModAt, type ClassResult, type Scenario } from '../scenario';
import { Bolts, V, X } from './helpers';
import { weaverKit } from './kit';
import { Card } from './mixes';
import { WEAVER, type WeaverBuild } from './rules';

// -- evaluation ---------------------------------------------------------------------------------------------------------

export interface WeaverResult {
  damage: ClassResult;
  heal: ClassResult;
  support: ClassResult;
  defense: Durability;
}

export function evaluateWeaver(s: Scenario, b: WeaverBuild | null): WeaverResult {
  const build = WEAVER_BASE_BUILD;
  const ac = WEAVER.ac();
  const facts = factsOf(build, s);
  const c: PCtx = { ...partyCtx(s, mainModAt(s.level)), selfAc: ac };
  const res = { kind: 'chi' as const, max: facts.chiMax };
  const base = elementium(build)(s);
  const p = attackOdds(facts.atk, c.tgt.ac, facts.critMin).pHit;
  const dist = hitDistribution(new Array<number>(facts.uses).fill(p));
  const bolts: Bolts = {
    anyHit: 1 - (1 - p) ** facts.uses,
    hits: facts.uses * p,
    p,
    uses: facts.uses,
    dist,
  };
  const kit = b ? weaverKit(b, s.level, bolts, base.atWill) : null;

  const boltsBase: Play = {
    name: 'Bolts',
    lane: 'action',
    rounds: 1,
    per: { damage: () => base.atWill },
  };
  const plainBlast: Play = {
    name: 'Blast',
    lane: 'action',
    chi: 1,
    from: 5,
    rounds: 1,
    per: { damage: (cc) => cc.T * saveDamage(7, cc.pFail, true) },
  };
  const wardPlain: Play = {
    name: 'Elemental Ward',
    lane: 'reaction',
    from: 2,
    chi: 1,
    rounds: 1,
    per: {
      support: (cc) => wardSupport(cc),
      defense: (cc) => wardDefense(cc),
    },
  };
  const plays = kit ? kit.plays : [];

  const without = evaluateAxis([boltsBase, plainBlast], res, c, 'damage');
  const withC = evaluateAxis(kit ? plays : [boltsBase, plainBlast], res, c, 'damage');
  const damage: ClassResult = {
    burst: base.burst + (withC.burst - without.burst),
    nova: base.nova + (withC.nova - without.nova),
    sustained: base.sustained + (withC.sustained - without.sustained),
    atWill: base.atWill + (withC.atWill - without.atWill),
  };
  const heal = evaluateAxis(kit ? plays : [wardPlain], res, c, 'heal');
  const support = evaluateAxis(kit ? plays : [wardPlain], res, c, 'support');
  const chassisBody: Play[] =
    s.level >= 14 && !plays.some((pl) => pl.name === 'Elemental Body')
      ? [
          {
            name: 'Elemental Body',
            lane: 'bonus',
            from: 14,
            chi: 5,
            rounds: 3,
            pool: { id: 'body', per: 'encounter', n: () => 1 },
            per: { defense: (cc: PCtx) => (2 * cc.level) / 3 },
          },
        ]
      : [];
  const defense = durabilityOf(
    ac,
    elementiumHp(s.level),
    [...(kit ? plays : [wardPlain]), ...chassisBody],
    res,
    s,
  );
  return { damage, heal, support, defense };
}

/** What each line of a card is worth at a level and enemy count (damage-equivalent, all axes but `defense`, which repeats the support of a Ward), and the Ward it is measured against. */
export function cardLines(m: Card, s: Scenario) {
  const c: PCtx = { ...partyCtx(s, mainModAt(s.level)), selfAc: WEAVER.ac() };
  const facts = factsOf(WEAVER_BASE_BUILD, s);
  const p = attackOdds(facts.atk, c.tgt.ac, facts.critMin).pHit;
  const dist = hitDistribution(new Array<number>(facts.uses).fill(p));
  const k: Bolts = {
    anyHit: 1 - (1 - p) ** facts.uses,
    hits: facts.uses * p,
    p,
    uses: facts.uses,
    dist,
  };
  const x: X = { c, k, w: elementium(WEAVER_BASE_BUILD)(s).atWill };
  const tot = (v: V) => (v.damage ?? 0) + (v.heal ?? 0) + (v.support ?? 0);
  return {
    bolt: k.anyHit * tot(m.bolt(x)),
    twBolt: tot(m.twBolt(x)),
    twBlast: tot(m.twBlast(x)),
    twWard: tot(m.twWard(x)),
    ward: wardSupport(c),
  };
}
