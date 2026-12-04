import type { Axis6 } from '../axes';
import type { KitBuilder, Piece } from './kit';
import type { Extras } from './nodes';

/**
 * Weaver Calling (`weaverCalling.json`, `docs/design/Weaver_Draft.md`): four modes per Action (A, B, A>B, B>A), the 24 mix
 * cards (a Bolt effect and three Twists each), the Deepening features (L7, L14), the Binding (L10, Body L14, Apex L15).
 * Every card line is the legacy line (`src/sim/weaver/mixes.ts`) translated to expressions; as there, the numbers are
 * estimates and the engine picks the best mode per lane and per axis. The legacy "support" splits into `control` (enemy denial)
 * and `support` (ally buffs and healing), "defense" is `survivability`. Not modelled (as in the legacy sim): the Bend lines
 * beyond a flat utility (1.5 each, the A>B line from level 3 and the B>A line from level 7; none changes speed), the Binding Body lines (worth 0.1-0.4 of a yardstick), ranges.
 */
type Lines = Partial<Record<Axis6, string>>;
interface Card {
  bolt: Lines;
  twBolt: Lines;
  twBlast: Lines;
  twWard: Lines;
  blastBolt?: Lines;
}
const ctl = (s: string): Lines => ({ control: s });
const dmg = (s: string): Lines => ({ damage: s });
const sup = (s: string): Lines => ({ support: s });
const both = (s: string): Lines => ({ survivability: s, support: s });
/** `pts` more Ward reduction: for the character (survivability) and, at half weight, for an ally the Twist covers (support). */
const wardAdd = (pts: string): Lines => ({
  survivability: `$HOY * (min($WARD + ${pts}, $DPA) - min($WARD, $DPA))`,
  support: `0.5 * (min($WARD + ${pts}, $DPH) - min($WARD, $DPH))`,
});
const rust = (red: string) => `0.7 * enemyDpr * min(${red}, $DPH) / $DPH`;
const half = 'max(1, floor(prof / 2))';
/** a creature regains hit points equal to half your main modifier (minimum 1), counted at the overheal factor */
const HEAL_HALF = '$EFF * max(1, floor(mod / 2))';
/** one ally moves `ft` feet without provoking opportunity attacks (the Evasive Ward / `MOVE` convention: 0.12 of an enemy attack at 10 feet) */
const moveAlly = (ft: number) => `${(ft / 10).toFixed(2)} * 0.12 * $DPA`;
const halfMod = 'max(1, floor(mod / 2))';

const merge = (...ls: Lines[]): Lines => {
  const out: Lines = {};
  for (const l of ls)
    for (const [a, e] of Object.entries(l) as [Axis6, string][])
      out[a] = out[a] ? `(${out[a]}) + (${e})` : e;
  return out;
};

const CARDS: Record<string, Card> = {
  'earth>metal': {
    // Magnetism (E3): "up to two creatures" (was all allies), 0.8 for the metal-weapon restriction
    bolt: sup('0.8 * min(allies, 2) * allyDpr * (1 / 20 / allyHit)'),
    twBolt: ctl('0.04 * $E'),
    twBlast: dmg('$T3 * 0.4 * 0.25 * 3.5'),
    twWard: wardAdd('0.5 * prof'),
  },
  'metal>earth': {
    // Shielding (E3): also "the target has disadvantage on the next attack roll it makes against that creature": 0.12 of an enemy round
    // (0.6 of a creature's single disadvantaged attack `$ONE` = 0.2; the enemy picks its victim)
    bolt: merge(both(`$HOY * min(${halfMod}, $DPH)`), ctl('0.12 * $E')),
    twBolt: both(`min(2, hitsTaken) * min(${halfMod}, $DPH)`),
    twBlast: sup(`allies * $HOY * min(${halfMod}, $DPH) * 0.5`),
    // "after the Ward, you gain the Bolt's absorption": yourself only, so survivability alone (judge fix: it was also support)
    twWard: { survivability: `$HOY * min(${halfMod}, $DPH)` },
  },
  'earth>wood': {
    // Roots (E3): "spends 15 extra feet" (was 10; a speed cut is priced 0.04 at 5 ft, 0.06 at 10 ft, 0.08 at 15 ft)
    bolt: ctl('0.08 * $E'),
    twBolt: ctl('0.05 * $E'),
    twBlast: ctl('$T3 * pFail * 0.4 * $E'),
    twWard: { support: '0.35 * $DPH * 0.5', survivability: '$HOY * 0.35 * $DPH * 0.5' },
  },
  'wood>earth': {
    // Control (E3): also "one ally within 30 feet can move up to 10 feet without provoking opportunity attacks"
    bolt: merge(ctl('0.05 * $E'), sup(moveAlly(10))),
    twBolt: ctl('0.07 * $E'),
    twBlast: ctl('$T3 * pFail * 0.25 * $E'),
    twWard: { support: '0.15 * $DPH', survivability: '$HOY * 0.15 * $DPH' },
  },
  'earth>water': {
    bolt: ctl('0.03 * $E'),
    twBolt: ctl('0.13 * $E'), // speed halved 0.1 plus disadvantage on Strength checks and saves 0.03 (final audit 2: it was 0.09, below the halving alone)
    twBlast: ctl('$T3 * pFail * ($DIS * 0.75 + 0.1 * $E)'), // plus the halved speed the text gives (final audit 2: it was missing)
    twWard: wardAdd('0.08 * prof'), // fire damage only (share 0.08): it was 0.25
  },
  'water>earth': {
    // Growth (E3): the reach clause is gone, so 0.08 -> 0.06 (size only)
    bolt: sup('0.06 * allyDpr'),
    twBolt: { support: '0.03 * $E + 0.5 * (prof + mod)', survivability: '0.5 * (prof + mod)' },
    twBlast: sup('allies * 0.06 * allyDpr'),
    twWard: ctl('0.05 * $E'),
  },
  'earth>fire': {
    // Magma (E3): also one ally moves up to 10 feet along the trail without provoking opportunity attacks
    bolt: merge(ctl('0.03 * $E'), sup(moveAlly(10))),
    twBolt: dmg('0.8 * prof'),
    twBlast: dmg('$T3 * 0.8 * prof'),
    twWard: dmg('min(T, 2) * 0.5 * prof * 0.7'),
  },
  'fire>earth': {
    // Meteor (E3): Bolt "range 60 feet (not priced) and disadvantage on the next Strength or Dexterity saving throw" 0.06 (one save type 0.05,
    // two types 0.06, three types 0.075, any save 0.09, PB off the next save 0.08, half PB 0.04); Blast Twist also "and saving throws" (0.09 of an enemy round, the any-save price)
    bolt: ctl('0.06 * $E'),
    twBolt: dmg('pFail * prof * min(T, 2)'),
    twBlast: ctl('$T3 * pFail * ($DIS * 0.75 + 0.09 * $E)'),
    twWard: dmg('prof * if(T > 1, 0.8, 0.5)'),
  },
  'air>metal': {
    // Acoustics (E3): also one ally moves up to 5 feet without provoking opportunity attacks
    // final audit 2: advantage on a Wisdom save for you and the allies is an ally buff (support 0.04, as Charcoal), not control
    bolt: sup('0.04 * $E'), // Round I: the 5 ft ally move was dropped from the text
    twBolt: dmg('0.7 * prof * min(1, 0.4 + 0.3 * (T - 1))'),
    twBlast: dmg('$T3 * 0.8'),
    twWard: merge(wardAdd('prof'), ctl('0.02 * $E')),
  },
  'metal>air': {
    // Antimagic (E3): also "the target has disadvantage on the next Strength or Constitution saving throw" 0.06, plus 0.02 for the +2 against magic
    bolt: ctl('0.08 * $E'),
    twBolt: ctl('0.05 * $E'),
    twBlast: ctl('$T3 * pFail * 0.02 * $E'),
    twWard: wardAdd('1.3 * prof'),
  },
  'air>wood': {
    // Luck (E3): "one ally within 30 feet has advantage on the next attack roll it makes" (the Shrapnel Ward Twist price); the crit denial moved out (it stays in the Blast Twist)
    bolt: sup('allyPerAttack * advGain'),
    twBolt: sup('allyPerAttack * 0.2'),
    twBlast: ctl('$T3 * pFail * 0.05 * $E'),
    twWard: wardAdd('1.1 * prof'),
  },
  'wood>air': {
    bolt: ctl('0.08 * $E'),
    // Time Twist (E3): "the stutter gives the target disadvantage on the next Dexterity saving throw" 0.05 (was 0.1 on the rewind, which moves an ally and denies nothing)
    twBolt: ctl('0.05 * $E'),
    twBlast: ctl('$T3 * pFail * 0.15 * $E'),
    // Time Ward Twist (Round G): the delay itself is not priced; the stated benefit is that the attacker has disadvantage on its next attack roll against you (the Study Ward price, $HOY * $ONE)
    twWard: { survivability: '$HOY * $ONE' }, // Round G: the attacker has disadvantage on its next attack roll against you (the Study Ward price): "reduce the damage by an additional half PB" (and the delay)
  },
  'air>water': {
    // "attack rolls against you ... have disadvantage" protects you only: survivability, no control (judge fix, E3; it was counted on both)
    bolt: { survivability: '0.3 * $DISYOU' },
    twBolt: { survivability: '0.5 * $DISYOU + 0.04 * $E' }, // moving through spaces is neither control nor a second survivability line (final audit 2)
    twBlast: { survivability: '0.5 * $DISYOU', control: '0.5 * $DISYOU' },
    // disadvantage on its attack rolls against YOU: survivability only (final audit 2: control removed)
    twWard: { survivability: '0.5 * $DISYOU' },
  },
  'water>air': {
    // Illusion (E3): also one ally within 30 feet regains hit points equal to half your main modifier (minimum 1)
    bolt: merge(ctl('0.02 * $E'), sup(HEAL_HALF)),
    twBolt: ctl('$ONE'), // final audit 3: the target has disadvantage on one attack roll (no longer 'an enemy that can see the image'): $ONE, as Cover tracks Ward
    twBlast: ctl('$T3 * pFail * 0.3 * $E'),
    twWard: merge(wardAdd('prof'), { survivability: '0.15 * $DISYOU' }),
  },
  'air>fire': {
    // Friction (E3): also one ally moves up to 10 feet without provoking opportunity attacks
    bolt: merge(ctl('0.06 * $E'), sup(moveAlly(10))), // "cannot move more than 20 feet": a speed cut of about 10 feet, 0.06 (final audit 2: it was 0.02)
    twBolt: dmg('0.4 * (prof + mod)'),
    twBlast: dmg('$T3 * pFail * 0.4 * prof'),
    twWard: merge(wardAdd('prof'), dmg('(action / 3) * advGain')),
  },
  'fire>air': {
    bolt: ctl('0.02 * $E'),
    twBolt: { control: '0.35 * $DIS', survivability: '0.06 * $E' },
    twBlast: ctl('$T3 * pFail * 0.2 * $E'),
    twWard: merge(wardAdd('prof'), {
      control: 'pFail * $E * enemyHit * 0.25',
      survivability: 'pFail * $E * enemyHit * 0.125',
    }),
  },
  'metal>water': {
    bolt: { control: rust('prof'), survivability: `0.5 * ${rust('prof')}` },
    twBolt: ctl(`1.2 * (${rust('floor(1.5 * prof)')} - ${rust('prof')}) + 0.04 * $E`),
    twBlast: ctl('$T3 * pFail * 0.05 * $E'),
    twWard: merge(wardAdd('prof'), ctl('0.05 * $E')),
  },
  'water>metal': {
    // Acid (E3): on a hit one ally within 30 feet regains hit points equal to half your main modifier (minimum 1)
    bolt: merge(dmg('action * 0.03'), sup(HEAL_HALF)),
    twBolt: dmg('prof'),
    twBlast: ctl('0.03 * $E'),
    twWard: merge(wardAdd('prof'), { survivability: '0.15 * $DISYOU' }),
  },
  'metal>fire': {
    // Shrapnel (E3): also one ally within 30 feet regains hit points equal to half your main modifier (minimum 1)
    bolt: merge(
      dmg('0.5 * action * (attacks - 1) * hit * (1 - hit) / attacks / max($P1, 0.001)'),
      sup(HEAL_HALF),
    ),
    twBolt: dmg(`(attacks - 1) * hit * ${half}`),
    twBlast: dmg(`$T3 * pFail * 0.8 * ${half}`),
    twWard: merge(wardAdd('prof'), sup('allyPerAttack * advGain')),
    blastBolt: {},
  },
  'fire>metal': {
    // Explosion (E3): Bolt "disadvantage on the next Strength, Dexterity or Constitution saving throw" (three save types 0.075; it was the next
    // Intelligence save, 0.01); Blast Twist also "and on the first saving throw they make" (0.09, the any-save price)
    bolt: ctl('0.075 * $E'),
    twBolt: dmg(`0.9 * prof + 0.1 * ${half}`),
    twBlast: ctl('$T3 * pFail * (0.25 + 0.09) * $E'),
    twWard: merge(wardAdd('prof'), ctl('0.06 * $E')),
  },
  'wood>water': {
    // Sap (E3): also "the target has disadvantage on the next Dexterity saving throw" 0.05 (the "stable" clause is not priced, as before; it was 0.01)
    bolt: ctl('0.15 * $E'), // Round G: also speed halved (0.1) until the start of your next turn
    twBolt: { support: 'prof * $EFF' }, // sealed: heals, no poison, ends bleeding; no control in the text (final audit 2)
    twBlast: ctl('$T3 * pFail * 0.25 * $E'), // speed 0 (0.2) plus disadvantage on Dexterity saves (0.05); final audit 2: it was 0.35
    twWard: wardAdd('prof'),
  },
  'water>wood': {
    bolt: sup('0.5 * (4.5 + conMod) * $EFF'),
    twBolt: sup('0.5 * mod * $EFF'),
    twBlast: sup('allies * 0.5 * (4.5 + conMod) * $EFF'),
    twWard: merge(wardAdd('prof'), sup('0.5 * (4.5 + conMod) * $EFF')),
  },
  'wood>fire': {
    // Charcoal (E3 model fix): "a creature of your choice has advantage on its next Constitution save" is an ally buff: support 0.04, not control 0.05
    bolt: sup('0.04 * $E'),
    twBolt: dmg(half),
    twBlast: dmg(`$T3 * ${half} * 0.7`),
    // "any ongoing burning on you ends, advantage on saves against catching fire": it protects you only, so no control (judge fix, E3)
    twWard: wardAdd('prof'),
  },
  'fire>wood': {
    bolt: { survivability: '0.3 * $DISYOU' }, // Hide: attackers cannot see you, survivability only (final audit 2)
    twBolt: ctl('0.25 * $DIS + 0.04 * $E'), // Round I: the smoke also reduces the target's speed by 5 ft (-5 ft 0.04)
    twBlast: ctl('$T3 * pFail * 0.3 * $E'),
    twWard: merge(wardAdd('prof'), { survivability: '0.2 * $DISYOU' }),
  },
};

/** The pure element's additional effect on a Bolt (Fire ignite ... Wood temporary hit points). */
const pureBolt = (el: string, level: number): Lines =>
  el === 'wood'
    ? {
        // you or one ally (0.6, final audit 3)
        survivability: '0.6 * prof',
        // Round M: the Wood bolt reduces the speed by 10 ft at every level (0.06; the Round G/H level gates are gone)
        control: '0.06 * $E',
      }
    : el === 'air' && level >= 5
      ? ctl('(0.04 * $E + 0.05 * $DPH)') // Round G: from level 5 the push adds a -1 penalty to the next attack roll
      : ctl('0.04 * $E'); // Water -5 ft (Round G), like Wood

/** Snag (Stage C3, from level 7): once per turn a blend bolt that hits gives the target a -1 penalty to attack rolls until your next turn (-2 from level 11). */
const SNAG = (level: number): Lines => ctl(level >= 11 ? '0.15 * $E' : '0.1 * $E');

const scale = (l: Lines, f: string): Lines =>
  Object.fromEntries(Object.entries(l).map(([a, e]) => [a, `(${e}) * ${f}`]));
const OFF_TRIGGER: Record<string, number> = {
  earth: 0.9,
  air: 0.6,
  metal: 0.35,
  water: 0.75,
  wood: 0.7,
  fire: 0.6,
};

export function weaverFeatures(kb: KitBuilder, extras: Extras): void {
  const x = kb.x;
  const c = x.c;
  if (x.level < 3) return;
  const A = c.el1;
  const B = c.el2;
  // Round I: Illusion's Twist Bolt is a penalty equal to PB to the first attack roll (the -N convention, 0.05 N x $DPH; it was disadvantage, $ONE)
  const card = (k: string): Card | undefined => {
    const c0 = CARDS[k];
    return c0 && k === 'water>air' ? { ...c0, twBolt: ctl('0.05 * prof * $DPH') } : c0;
  };
  const cardAB = card(`${A}>${B}`);
  const cardBA = card(`${B}>${A}`);
  if (!cardAB || !cardBA) return;
  const binding = x.level >= 10 ? c.weaverBinding : null;
  const apex = x.level >= 15;
  const deep = c.weaverDeepening.slice(0, x.level >= 14 ? 3 : x.level >= 7 ? 2 : 0);

  // Deepening: offense on the element's vessel bolts, defense on its Wards, utility flat
  const featureOffense = (vessel: string): Lines => {
    const d = deep.filter((id) => id === `${vessel}-off`);
    if (d.length === 0) return {};
    const p = vessel === 'air' ? '$P2' : '$P1';
    // E3: half PB plus 1 for every element but Fire (Close Burn stays at half PB)
    return dmg(
      `${vessel === 'fire' ? half : '(' + half + ' + 1)'} * ${p} * ${OFF_TRIGGER[vessel]}`,
    );
  };
  const featureDefense = (vessel: string): Lines => {
    if (!deep.includes(`${vessel}-def`)) return {};
    const pts = half;
    let l = wardAdd(pts);
    if (vessel === 'metal') l = merge(l, { survivability: '$HOY * acValue * 0.6' }); // +1 AC until your next turn on a Ward: Blade Ward's price (final audit 2)
    if (vessel === 'earth') l = merge(l, ctl('0.06 * $E'));
    if (vessel === 'air') l = merge(l, { survivability: '$HOY * 0.06 * $DPA' }); // Round G: Featherstep moves you 5 ft out of reach as part of the Ward (half of the 10 ft Evasive Ward, 0.12 * $DPA)
    if (vessel === 'water') l = merge(l, { survivability: `max(1, floor(prof / 2)) * $EFF` }); // "you regain": yourself only (final audit 2: support removed)
    return l;
  };
  deep.forEach((id) => {
    if (!id.endsWith('-util')) return;
    const el = id.split('-')[0]!;
    kb.add({
      name: `Weaver Deepening (${id})`,
      from: 7,
      per: { utility: '2.5', ...(el === 'air' ? { mobility: '0.5' } : {}) }, // Skybound carries a willing creature with a gust: not a speed (was 2)
      source: 'Deepening utility feature: a skill with expertise plus Bend reach (estimate)',
    });
  });

  const duet = (m: { vessel: string; other: string; pure: boolean; mix: Card | null }): Lines =>
    binding === 'harmony' && m.pure
      ? scale(pureBolt(m.other, x.level), apex ? '1 + 0.6 * (min($HITS, T) - 1) / $P1' : '1')
      : {};
  const fuse = (m: { vessel: string; other: string; mix: Card | null }): Lines =>
    binding === 'fusion' && m.mix ? card(`${m.other}>${m.vessel}`)!.bolt : {};
  const clashFactor = apex ? 1.25 : 1;
  const twist = (l: Lines, other: Lines): Lines => {
    let v = l;
    if (binding === 'fusion' && apex) {
      const o = other;
      v = merge(l, Object.fromEntries(Object.entries(o).filter(([a]) => a !== 'damage')) as Lines);
      if (o.damage) v = { ...v, damage: l.damage ? `max(${l.damage}, ${o.damage})` : o.damage };
    }
    if (binding !== 'tension') return v;
    const w: Partial<Record<Axis6, number>> = { damage: 0.5, support: 0.5, survivability: 1 };
    return Object.fromEntries(
      Object.entries(v).map(([a, e]) => [
        a,
        `(${e}) + max(0, ${(0.7 * clashFactor).toFixed(3)} * (${e}) - ${w[a as Axis6] ?? 0.5} * prof * ${apex ? '0.667' : '1'})`,
      ]),
    ) as Lines;
  };

  const modes = [
    { id: 'a', label: A, vessel: A, other: B, pure: true, mix: null as Card | null },
    { id: 'b', label: B, vessel: B, other: A, pure: true, mix: null as Card | null },
    { id: 'ab', label: `${A}>${B}`, vessel: A, other: B, pure: false, mix: cardAB },
    { id: 'ba', label: `${B}>${A}`, vessel: B, other: A, pure: false, mix: cardBA },
  ];
  const join = (ls: Lines[]) => merge(...ls);
  const boltRider = (m: (typeof modes)[number]): Lines =>
    scale(
      join([
        m.mix ? merge(m.mix.bolt, x.level >= 7 ? SNAG(x.level) : {}) : pureBolt(m.vessel, x.level),
        duet(m),
        fuse(m),
      ]),
      '$P1',
    );
  const withExtras = (host: 'blast' | 'ward', l: Lines): Lines => {
    const out: Lines = { ...l };
    for (const [a, xs] of Object.entries(extras[host]) as [Axis6, string[]][])
      out[a] = [out[a], ...xs]
        .filter(Boolean)
        .map((s) => `(${s})`)
        .join(' + ');
    return out;
  };
  const piece = (p: Omit<Piece, 'per'>, per: Lines) => {
    if (Object.keys(per).length > 0) kb.add({ ...p, per });
  };
  const twistChi = 0.5; // Combo: about every second Twist is free

  for (const m of modes) {
    // Focus: half PB rounded down, minimum 1 (judge fix: it was 0.5 x PB)
    const focus = m.pure ? dmg(`${half} * $P1`) : {};
    const rider = merge(boltRider(m), featureOffense(m.vessel), focus);
    piece(
      { name: `Bolts (${m.label})`, from: 3, lane: 'action', source: m.label },
      merge({ damage: 'action' }, rider),
    );
    if (m.mix)
      piece(
        {
          name: `Bolts + Twist (${m.label})`,
          from: 3,
          lane: 'action',
          chi: twistChi,
          source: m.label,
        },
        merge(
          { damage: 'action' },
          rider,
          twist(m.mix.twBolt, card(`${m.other}>${m.vessel}`)!.twBolt),
        ),
      );
    const blastRider = scale(
      m.mix ? (m.mix.blastBolt ?? m.mix.bolt) : pureBolt(m.vessel, x.level),
      'min(T, 3) * pFail',
    );
    const blastBase = '(attacks - 1) * strike + T * 7 * $SD';
    piece(
      { name: `Blast (${m.label})`, from: 5, lane: 'action', chi: 1, source: m.label },
      withExtras('blast', merge({ damage: blastBase }, blastRider)),
    );
    if (m.mix)
      piece(
        {
          name: `Blast + Twist (${m.label})`,
          from: 5,
          lane: 'action',
          chi: 1 + twistChi,
          source: m.label,
        },
        withExtras(
          'blast',
          merge(
            { damage: blastBase },
            blastRider,
            twist(m.mix.twBlast, card(`${m.other}>${m.vessel}`)!.twBlast),
          ),
        ),
      );
    const ward: Lines = { survivability: '$WARDF' };
    piece(
      { name: `Ward (${m.label})`, from: 2, lane: 'reaction', chi: 1, source: m.label },
      withExtras('ward', merge(ward, featureDefense(m.vessel))),
    );
    if (m.mix)
      piece(
        { name: `Ward + Twist (${m.label})`, from: 3, lane: 'reaction', chi: 2, source: m.label },
        withExtras(
          'ward',
          merge(
            ward,
            featureDefense(m.vessel),
            twist(m.mix.twWard, card(`${m.other}>${m.vessel}`)!.twWard),
          ),
        ),
      );
  }
  // the Bend lines of both mixes from level 3 (Round M; the B>A line was level 7): a utility worth 1.5 each (the cards are about senses,
  // shaping, fog, illusions, rope and fire-making); none of them changes speed or movement a round (a rope ladder, a slow fall
  // and a grippy surface are utilities, not mobility)
  // Round I: Weaver Body (level 14): the first Weave Twist you use in Elemental Body each combat also gives you temporary hit points equal to half PB (rounded up), once per combat (0.8 a point, a third of the rounds)
  kb.add({
    name: 'Weaver Body temporary hit points', // Round J: one and a half times PB, rounded up (was half PB)
    from: 14,
    per: { survivability: '0.8 * ceil(1.5 * prof) / 3' },
    source: 'Weaver Body: half PB temporary hit points once per combat (Round I)',
  });
  kb.add({
    name: 'Weaver Bend (A>B)',
    from: 3,
    per: { utility: '1.5' },
    source: 'Weave: the Bend line of the A>B mix card (estimate)',
  });
  kb.add({
    name: 'Weaver Bend (B>A)',
    from: 3,
    per: { utility: '1.5' },
    source:
      'Weave: the Bend line of the B>A mix card, from level 3 (Round M; was level 7) (estimate)',
  });
}
