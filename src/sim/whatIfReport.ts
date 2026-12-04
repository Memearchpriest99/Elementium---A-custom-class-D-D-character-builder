import { evaluateAir } from './airPlays';
import { evaluateEarth } from './earthPlays';
import { WATER_BASE_BUILD } from './elementium';
import { PARTY, partyCtx } from './party';
import { LEVELS, mainModAt } from './scenario';
import { MIX_LEVELS, mixGain, sixMean } from './spiritReport';
import { MIX_LIST as SPIRIT_MIXES } from './spiritPlays';
import { evaluateWater } from './waterPlays';
import {
  BINDINGS,
  MODES,
  bandOf,
  bindingBeats,
  parityOf,
  pureVsBlend,
  withKnobs,
} from './weaverReport';
import { MIX_LIST as WEAVER_MIXES, PAIRS, WEAVER, type Binding } from './weaverPlays';
import { f, at } from './reportUtil';

/** Runs `fn` with the what-if ally mix, then restores the Fighter-only party. */
export function withParty<T>(mix: 'fighters' | 'mixed', fn: () => T): T {
  const old = PARTY.mix;
  PARTY.mix = mix;
  try {
    return fn();
  } finally {
    PARTY.mix = old;
  }
}
const x2 = (n: number) => n.toFixed(2);
const pct = (a: number, b: number) =>
  b > 0.05 ? `${a >= b ? '+' : ''}${Math.round(((a - b) / b) * 100)}%` : '-';
const signed = (n: number) => (n >= 0 ? '+' : '') + f(n);

/** Task B: the Binding Body line priced as a stand-alone 5-chi play (off) and as one purchase with the chassis Body (on). Level 14 is not a sim level. */
export const BODY_LEVELS = [15, 18] as const;
export function bodyBeats(
  bd: Binding,
  t: number,
  shared: boolean,
  refund = 1,
  extra: Partial<typeof WEAVER> = {},
) {
  return withKnobs({ bodyShared: shared, bodyTwistRefund: refund, ...extra }, () =>
    bindingBeats(bd, 'body', t),
  );
}
export function peaks(
  level: number,
  t: number,
  bd: Binding | undefined,
  shared: boolean,
  refund = 1,
  extra: Partial<typeof WEAVER> = {},
) {
  return withKnobs({ bodyShared: shared, bodyTwistRefund: refund, ...extra }, () =>
    bandOf(level, t, bd),
  );
}

/** Task C: per-ally numbers of the active party. */
export function partyRow(level: number) {
  const a = partyCtx(at(level, 1), mainModAt(level));
  return { dpr: a.ally.dpr, attacks: a.ally.attacks, adv: a.advGain };
}

export function mixSwing() {
  const fi = new Map<string, number>();
  const mx = new Map<string, number>();
  for (const [mix, store] of [
    ['fighters', fi],
    ['mixed', mx],
  ] as const) {
    withParty(mix, () => {
      for (const [a, b] of PAIRS) {
        const p = parityOf(a, b);
        store.set(`${a}>${b}`, p.rows[MODES.indexOf('ab')]!.total);
        store.set(`${b}>${a}`, p.rows[MODES.indexOf('ba')]!.total);
      }
    });
  }
  return WEAVER_MIXES.map((m) => ({
    id: m.id,
    name: m.name,
    fighters: fi.get(m.id)!,
    mixed: mx.get(m.id)!,
  }));
}
export function spiritSwing() {
  const total = (id: string) => {
    let n = 0,
      sum = 0;
    for (const l of MIX_LEVELS)
      for (const t of [1, 3]) {
        const g = mixGain(id, l, t);
        sum += g.damage + g.heal + g.support;
        n++;
      }
    return sum / n;
  };
  return SPIRIT_MIXES.map((m) => ({
    id: m.id,
    fighters: withParty('fighters', () => total(m.id)),
    mixed: withParty('mixed', () => total(m.id)),
  }));
}
export function callingSupport(mix: 'fighters' | 'mixed') {
  return withParty(mix, () => {
    const sc = (l: number) => at(l, 1);
    const entries: [string, (l: number) => number][] = [
      ['Water Ice', (l) => evaluateWater(WATER_BASE_BUILD, sc(l), 'ice').support.sustained],
      ['Water Blood', (l) => evaluateWater(WATER_BASE_BUILD, sc(l), 'blood').support.sustained],
      ['Air Trickery', (l) => evaluateAir(sc(l), 'trickery').support.sustained],
      ['Earth Space', (l) => evaluateEarth(sc(l), 'space').support.sustained],
    ];
    return entries.map(([label, fn]) => ({
      label,
      ratios: LEVELS.map((l) => fn(l) / sixMean('support', l, 1)),
    }));
  });
}

export function renderWhatIfReport(): string {
  const L: string[] = [
    '# What-if report: the shared Body purchase (Weaver) and a mixed party',
    '',
    "Written by `src/sim/whatIf.test.ts`. Both knobs are OFF in every other report. Sustained values; level 14 is not a sim level (the casters' tables are for 2, 5, 8, 11, 15, 18), so the Body is first seen at 15.",
    '',
  ];

  L.push(
    '## B. Weaver `bodyShared`: the Binding Body line as one purchase with the chassis Body',
    '',
    'Beat value of the Body line (damage-equivalent per round, mean of 12 pairs, level 15, with and without the line). OFF = a stand-alone 5-chi play; ON = one 5-chi Body that carries the line, the temporary hit points and the free Twists (5 chi minus three rounds of Twist chi).',
    '',
    '| Binding | enemies | OFF total | ON total | ON damage | ON healing | ON support | ON defense |',
    '|---|---:|---:|---:|---:|---:|---:|---:|',
  );
  for (const bd of BINDINGS)
    for (const t of [1, 3]) {
      const o = bodyBeats(bd, t, false),
        n = bodyBeats(bd, t, true);
      L.push(
        `| ${bd} | ${t} | ${x2(o.total)} | ${x2(n.total)} | ${x2(n.damage)} | ${x2(n.heal)} | ${x2(n.support)} | ${x2(n.defense)} |`,
      );
    }
  L.push(
    '',
    'Sensitivity: ON with only half of the Twist chi refunded (`bodyTwistRefund` 0.5), total:',
    '',
    '| Binding | 1 enemy | 3 enemies |',
    '|---|---:|---:|',
  );
  for (const bd of BINDINGS)
    L.push(
      `| ${bd} | ${x2(bodyBeats(bd, 1, true, 0.5).total)} | ${x2(bodyBeats(bd, 3, true, 0.5).total)} |`,
    );

  L.push(
    '',
    'Peak ratio to the yardsticks (largest over 12 pairs and four Deepening layouts):',
    '',
    '| Binding | level | enemies | damage OFF | damage ON | support OFF | support ON | healing OFF | healing ON |',
    '|---|---:|---:|---:|---:|---:|---:|---:|---:|',
  );
  for (const bd of [undefined, ...BINDINGS])
    for (const lv of BODY_LEVELS)
      for (const t of [1, 3]) {
        const o = peaks(lv, t, bd, false),
          n = peaks(lv, t, bd, true);
        L.push(
          `| ${bd ?? 'none'} | ${lv} | ${t} | ${x2(o.damage)} | ${x2(n.damage)} | ${x2(o.support)} | ${x2(n.support)} | ${x2(o.heal)} | ${x2(n.heal)} |`,
        );
      }
  L.push(
    '',
    'The same peaks with half of the Twist chi refunded (`bodyTwistRefund` 0.5), a Weaver that Twists on only one lane or not every round:',
    '',
    '| Binding | level | enemies | damage | support | healing |',
    '|---|---:|---:|---:|---:|---:|',
  );
  for (const bd of BINDINGS)
    for (const lv of BODY_LEVELS)
      for (const t of [1, 3]) {
        const n = peaks(lv, t, bd, true, 0.5);
        L.push(`| ${bd} | ${lv} | ${t} | ${x2(n.damage)} | ${x2(n.support)} | ${x2(n.heal)} |`);
      }
  const pv0 = pureVsBlend(),
    pv1 = withKnobs({ bodyShared: true }, () => pureVsBlend());
  L.push(
    '',
    `Pure mode against blend (parity table means): OFF ${f(pv0.pure)} / ${f(pv0.blend)}, ON ${f(pv1.pure)} / ${f(pv1.blend)}.`,
  );

  L.push(
    '',
    '## C. Party mix: one Fighter, one Rogue, one Cleric, one Wizard (averaged over the three allies)',
    '',
    'Attack-roll damage per ally and the gain from advantage (damage-weighted), one enemy:',
    '',
    '| Level | Fighter-only dpr | mixed dpr | Fighter-only advantage gain | mixed advantage gain |',
    '|---|---:|---:|---:|---:|',
  );
  for (const l of LEVELS) {
    const a = withParty('fighters', () => partyRow(l)),
      b = withParty('mixed', () => partyRow(l));
    L.push(`| ${l} | ${f(a.dpr)} | ${f(b.dpr)} | ${x2(a.adv)} | ${x2(b.adv)} |`);
  }
  L.push(
    '',
    'Weaver mixes, parity value (damage + healing + support, mean of levels 8-18 and one and three enemies), Fighter-only party against the mixed party, largest swing first:',
    '',
    '| Mix | Fighter-only | mixed | change |',
    '|---|---:|---:|---:|',
  );
  const swing = mixSwing().sort(
    (p, q) => Math.abs(q.mixed - q.fighters) - Math.abs(p.mixed - p.fighters),
  );
  for (const r of swing)
    L.push(
      `| ${r.id} ${r.name} | ${f(r.fighters)} | ${f(r.mixed)} | ${pct(r.mixed, r.fighters)} (${signed(r.mixed - r.fighters)}) |`,
    );
  const mean = (k: 'fighters' | 'mixed') => swing.reduce((a, r) => a + r[k], 0) / swing.length;
  L.push(
    `| *mean of 24* | ${f(mean('fighters'))} | ${f(mean('mixed'))} | ${pct(mean('mixed'), mean('fighters'))} |`,
  );
  const pf = withParty('fighters', () => pureVsBlend()),
    pm = withParty('mixed', () => pureVsBlend());
  L.push(
    '',
    `Pure mode against blend: Fighter-only ${f(pf.pure)} / ${f(pf.blend)} (${x2(pf.blend / pf.pure)}), mixed ${f(pm.pure)} / ${f(pm.blend)} (${x2(pm.blend / pm.pure)}).`,
  );

  L.push(
    '',
    "Weaver peak ratios (against the six healers' and four damage classes' own numbers under the same party):",
    '',
    '| Binding | level | enemies | damage F | damage mixed | support F | support mixed | healing F | healing mixed |',
    '|---|---:|---:|---:|---:|---:|---:|---:|---:|',
  );
  for (const bd of [undefined, ...BINDINGS])
    for (const lv of [11, 15, 18])
      for (const t of [1, 3]) {
        const a = withParty('fighters', () => bandOf(lv, t, bd)),
          b = withParty('mixed', () => bandOf(lv, t, bd));
        L.push(
          `| ${bd ?? 'none'} | ${lv} | ${t} | ${x2(a.damage)} | ${x2(b.damage)} | ${x2(a.support)} | ${x2(b.support)} | ${x2(a.heal)} | ${x2(b.heal)} |`,
        );
      }

  L.push(
    '',
    'Spirit mixes, gain over the same lean build (damage + healing + support, mean of levels 8-18, one and three enemies):',
    '',
    '| Mix | Fighter-only | mixed | change |',
    '|---|---:|---:|---:|',
  );
  for (const r of spiritSwing().sort(
    (p, q) => Math.abs(q.mixed - q.fighters) - Math.abs(p.mixed - p.fighters),
  )) {
    L.push(
      `| ${r.id} | ${f(r.fighters)} | ${f(r.mixed)} | ${pct(r.mixed, r.fighters)} (${signed(r.mixed - r.fighters)}) |`,
    );
  }

  L.push(
    '',
    'Master Calling support, sustained, one enemy, ratio to the mean of the six support yardsticks:',
    '',
    `| Calling | party | ${LEVELS.map((l) => `L${l}`).join(' | ')} |`,
    `|---|---|${LEVELS.map(() => '---:').join('|')}|`,
  );
  const a = callingSupport('fighters'),
    b = callingSupport('mixed');
  a.forEach((r, i) => {
    L.push(
      `| ${r.label} | Fighters | ${r.ratios.map(x2).join(' | ')} |`,
      `| ${r.label} | mixed | ${b[i]!.ratios.map(x2).join(' | ')} |`,
    );
  });
  return L.join('\n') + '\n';
}
