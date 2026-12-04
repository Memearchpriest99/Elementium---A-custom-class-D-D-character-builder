import { damageYard, sixMean } from './spiritReport';
import { LEVELS, countsFor } from './scenario';
import type { Axis } from './engine';
import {
  FIRST_DRAFT,
  MIX_LIST,
  PAIRS,
  WEAVER,
  evaluateWeaver,
  lean,
  resetWeaver,
  type Binding,
  type ModeId,
  type Role,
  type WEl,
  type WeaverBuild,
} from './weaverPlays';
import { f, at } from './reportUtil';
import { PARTY } from './party';

/** Runs `fn` with some of the `WEAVER` knobs changed, then restores the draft. */
export function withKnobs<T>(patch: Partial<typeof WEAVER>, fn: () => T): T {
  Object.assign(WEAVER, patch);
  try {
    return fn();
  } finally {
    resetWeaver();
  }
}
/** Mean of the pure modes and of the blends over the 12 pairs (parity table values). */
export function pureVsBlend(levels: readonly number[] = [8, 11, 15, 18]) {
  let pure = 0,
    blend = 0;
  for (const [a, b] of PAIRS) {
    const r = parityOf(a, b, levels).rows;
    pure += (r[0]!.total + r[1]!.total) / 2;
    blend += (r[2]!.total + r[3]!.total) / 2;
  }
  return { pure: pure / PAIRS.length, blend: blend / PAIRS.length };
}

const x2 = (n: number) => n.toFixed(2);

export const BINDINGS: Binding[] = ['harmony', 'tension', 'fusion'];
export const MODES: ModeId[] = ['a', 'b', 'ab', 'ba'];
export const FULL_LEVELS = LEVELS.filter((l) => l >= 5);

const baseBuild = (a: WEl, b: WEl, over: Partial<WeaverBuild> = {}): WeaverBuild => ({
  id: `${a}-${b}`,
  label: `${a}+${b}`,
  a,
  b,
  ...over,
});

/** What a build adds on each axis (sustained): damage, healing, support and the damage its defenses prevent, over the same Weaver with no Calling. */
export function extraOf(b: WeaverBuild, level: number, targets: number) {
  const r = evaluateWeaver(at(level, targets), b),
    z = evaluateWeaver(at(level, targets), null);
  const out = {
    damage: r.damage.sustained - z.damage.sustained,
    heal: r.heal.sustained - z.heal.sustained,
    support: r.support.sustained - z.support.sustained,
    defense: r.defense.prevented.sustained - z.defense.prevented.sustained,
  };
  // the Ward's reduction is already in `support`, so `defense` is shown but not added again
  return { ...out, total: out.damage + out.heal + out.support };
}

/** The four modes of a pair priced one at a time (no Binding, no Deepening), averaged over levels 8-18 and one and three enemies. */
export function parityOf(
  a: WEl,
  b: WEl,
  levels: readonly number[] = [8, 11, 15, 18],
  twists = true,
) {
  const rows = MODES.map((m) => {
    const acc = { damage: 0, heal: 0, support: 0, defense: 0, total: 0 };
    let n = 0;
    for (const lv of levels)
      for (const t of [1, 3]) {
        const x = extraOf(baseBuild(a, b, { only: [m], noTwists: !twists }), lv, t);
        for (const k of Object.keys(acc) as (keyof typeof acc)[]) acc[k] += x[k];
        n++;
      }
    for (const k of Object.keys(acc) as (keyof typeof acc)[]) acc[k] /= n;
    return { mode: m, ...acc };
  });
  const mean = rows.reduce((s, r) => s + r.total, 0) / rows.length;
  return {
    rows,
    mean,
    spread: Math.max(...rows.map((r) => Math.abs(r.total - mean))) / (mean || 1),
  };
}

const yardCache = new Map<string, number>();
const yard = (axis: Axis, level: number, t: number) => {
  const key = `${axis}/${level}/${t}/${PARTY.mix}`; // the party changes the six healers' numbers
  if (!yardCache.has(key))
    yardCache.set(key, axis === 'damage' ? damageYard(level, t) : sixMean(axis, level, t));
  return yardCache.get(key)!;
};
/** The sustained ratios of a build to the yardsticks (damage, healing, support). */
export function ratiosOf(b: WeaverBuild | null, level: number, targets: number) {
  const r = evaluateWeaver(at(level, targets), b);
  return {
    damage: r.damage.sustained / yard('damage', level, targets),
    heal: r.heal.sustained / yard('heal', level, targets),
    support: r.support.sustained / yard('support', level, targets),
  };
}

/** What a build is worth in absolute sustained damage-equivalent per round (damage + healing + support), and the damage its Ward and Body stop. */
function absolute(b: WeaverBuild, level: number, targets: number) {
  const r = evaluateWeaver(at(level, targets), b);
  return {
    damage: r.damage.sustained,
    heal: r.heal.sustained,
    support: r.support.sustained,
    defense: r.defense.prevented.sustained,
  };
}
const diff = (p: ReturnType<typeof absolute>, q: ReturnType<typeof absolute>) => ({
  damage: p.damage - q.damage,
  heal: p.heal - q.heal,
  support: p.support - q.support,
  defense: p.defense - q.defense,
  total: p.damage - q.damage + p.heal - q.heal + p.support - q.support,
});
const deepOf = (a: WEl, b: WEl) => lean(a, b, ['off', 'off', 'def']);

/**
 * What each beat of a Binding adds, mean of the 12 pairs: the L10 feature (level 11, against the same Weaver with no Binding), the L14 Body line
 * (level 14, with and without the line) and the L15 Apex (level 15, with and without).
 */
export function bindingBeats(binding: Binding, beat: 'feature' | 'body' | 'apex', targets: number) {
  const level = beat === 'feature' ? 11 : 15;
  const acc = { damage: 0, heal: 0, support: 0, defense: 0, total: 0 };
  for (const [a, b] of PAIRS) {
    const full = baseBuild(a, b, { deepening: deepOf(a, b), binding });
    // the Body line is priced at level 15 without the Apex, the Apex on top of it
    const more = beat === 'body' ? { ...full, skip: ['apex' as const] } : full;
    const less =
      beat === 'feature'
        ? { ...full, binding: undefined }
        : {
            ...full,
            skip:
              beat === 'body'
                ? (['body', 'apex'] as ('body' | 'apex')[])
                : (['apex'] as ('body' | 'apex')[]),
          };
    const d = diff(absolute(more, level, targets), absolute(less, level, targets));
    for (const k of Object.keys(acc) as (keyof typeof acc)[]) acc[k] += d[k] / PAIRS.length;
  }
  return acc;
}

/** The marginal worth of one Deepening feature, in ratio points: the pair takes `role` on both elements, against the Utility feature on both, halved. */
export function roleGain(a: WEl, b: WEl, role: Role, level: number, targets: number) {
  const w = ratiosOf(
    baseBuild(a, b, { deepening: [`${a}-${role}`, `${b}-${role}`] }),
    level,
    targets,
  );
  const z = ratiosOf(baseBuild(a, b, { deepening: [`${a}-util`, `${b}-util`] }), level, targets);
  return {
    damage: (w.damage - z.damage) / 2,
    heal: (w.heal - z.heal) / 2,
    support: (w.support - z.support) / 2,
  };
}

/** Every pair with each Binding at a level: the largest ratio on each axis. */
export function bandOf(level: number, targets: number, binding?: Binding) {
  const out = { damage: 0, heal: 0, support: 0 };
  for (const [a, b] of PAIRS)
    for (const [roles, third] of [
      [['off', 'off', 'def'], 'a'],
      [['def', 'def', 'off'], 'a'],
      [['off', 'def', 'off'], 'b'],
      [['def', 'off', 'def'], 'b'],
    ] as [[Role, Role, Role], 'a' | 'b'][]) {
      const r = ratiosOf(
        baseBuild(a, b, { deepening: lean(a, b, roles, third), binding }),
        level,
        targets,
      );
      for (const k of Object.keys(out) as (keyof typeof out)[]) out[k] = Math.max(out[k], r[k]);
    }
  return out;
}

/** What one mix adds, on each axis, with all four modes offered (the pair's other mix kept), averaged like the parity table. */
export function mixValue(id: string, level: number, targets: number) {
  const m = MIX_LIST.find((x) => x.id === id)!;
  const other =
    m.vessel === m.payload ? null : MIX_LIST.find((x) => x.id === `${m.payload}>${m.vessel}`)!;
  const b = baseBuild(m.vessel, m.payload, { only: ['ab'] });
  const x = extraOf(b, level, targets);
  void other;
  return x;
}

export function renderWeaverReport(): string {
  const lines: string[] = [
    '# Weaver Calling: balance report',
    '',
    'Written by `src/sim/weaver.test.ts`. Numbers are sustained (the day), single target and three enemies (the latter from level 5). The design is in `docs/design/Weaver_Draft.md`; every number the sim reads is in `WEAVER` and the cards of `weaverPlays.ts`.',
    '',
  ];

  lines.push(
    '## Parity: the four modes of each pair, priced one at a time',
    '',
    'Extra value over a Weaver with no Calling: damage + healing + support + damage the defenses prevent (sustained, mean of levels 8, 11, 15, 18 and one and three enemies). "spread" is the largest gap from the pair mean. The draft asks for within about 10%.',
    '',
    '| Pair | A | B | A>B | B>A | spread |',
    '|---|---:|---:|---:|---:|---:|',
  );
  for (const [a, b] of PAIRS) {
    const p = parityOf(a, b);
    lines.push(
      `| ${a}+${b} | ${p.rows.map((r) => f(r.total)).join(' | ')} | ${Math.round(p.spread * 100)}% |`,
    );
  }
  lines.push(
    '',
    'Same, with no Twists (the free Bolt effects alone):',
    '',
    '| Pair | A | B | A>B | B>A | spread |',
    '|---|---:|---:|---:|---:|---:|',
  );
  for (const [a, b] of PAIRS) {
    const p = parityOf(a, b, [8, 11, 15, 18], false);
    lines.push(
      `| ${a}+${b} | ${p.rows.map((r) => f(r.total)).join(' | ')} | ${Math.round(p.spread * 100)}% |`,
    );
  }

  lines.push(
    '',
    '## What each blend is for (share of its extra by axis, level 11, three enemies)',
    '',
    '| Mix | role | damage | heal | support | defense |',
    '|---|---|---:|---:|---:|---:|',
  );
  for (const m of MIX_LIST) {
    const x = extraOf(baseBuild(m.vessel, m.payload, { only: ['ab'] }), 11, 3);
    lines.push(
      `| ${m.vessel}>${m.payload} ${m.name} | ${m.role} | ${f(x.damage)} | ${f(x.heal)} | ${f(x.support)} | ${f(x.defense)} |`,
    );
  }

  lines.push(
    '',
    '## Bindings: what each beat adds (damage-equivalent per round, sustained, mean of the 12 pairs; Deepening offense, offense, defense)',
    '',
    'The L10 feature is measured at level 11 against the same Weaver with no Binding, the Body line and the Apex at level 15 against the same Weaver without that beat (the Body line is priced without the Apex). "defense" is damage its Ward and Body stop (Clash costs it).',
    '',
    '| Binding | beat | enemies | damage | healing | support | defense | total |',
    '|---|---|---:|---:|---:|---:|---:|---:|',
  );
  for (const bd of BINDINGS)
    for (const beat of ['feature', 'body', 'apex'] as const)
      for (const t of [1, 3]) {
        const g = bindingBeats(bd, beat, t);
        lines.push(
          `| ${bd} | ${beat} | ${t} | ${f(g.damage)} | ${f(g.heal)} | ${f(g.support)} | ${f(g.defense)} | ${f(g.total)} |`,
        );
      }

  lines.push(
    '',
    '## Deepening features: a role taken on both elements against the Utility feature on both (ratio points per feature, mean of the 12 pairs)',
    '',
    '| Role | level | enemies | damage | healing | support |',
    '|---|---:|---:|---:|---:|---:|',
  );
  for (const role of ['off', 'def'] as Role[])
    for (const lv of [8, 11, 18])
      for (const t of [1, 3]) {
        const acc = { damage: 0, heal: 0, support: 0 };
        for (const [a, b] of PAIRS) {
          const g = roleGain(a, b, role, lv, t);
          for (const k of Object.keys(acc) as (keyof typeof acc)[]) acc[k] += g[k] / PAIRS.length;
        }
        lines.push(
          `| ${role} | ${lv} | ${t} | ${x2(acc.damage)} | ${x2(acc.heal)} | ${x2(acc.support)} |`,
        );
      }
  lines.push(
    '',
    'By element (ratio points at level 11 against one enemy, mean over the pairs that have the element): offense is damage, defense is support.',
    '',
    '| Element | offense | defense |',
    '|---|---:|---:|',
  );
  for (const el of ['earth', 'air', 'metal', 'water', 'wood', 'fire'] as WEl[]) {
    let off = 0,
      def = 0,
      n = 0;
    for (const [a, b] of PAIRS) {
      if (a !== el && b !== el) continue;
      const mine = (role: Role) => {
        const w = ratiosOf(
          baseBuild(a, b, {
            deepening: [
              a === el ? `${a}-${role}` : `${a}-util`,
              b === el ? `${b}-${role}` : `${b}-util`,
            ],
          }),
          11,
          1,
        );
        const z = ratiosOf(baseBuild(a, b, { deepening: [`${a}-util`, `${b}-util`] }), 11, 1);
        return [w.damage - z.damage, w.support - z.support] as const;
      };
      off += mine('off')[0];
      def += mine('def')[1];
      n++;
    }
    lines.push(`| ${el} | ${x2(off / n)} | ${x2(def / n)} |`);
  }

  const pv = pureVsBlend();
  const pv0 = withKnobs(FIRST_DRAFT, () => pureVsBlend());
  const pvNoFocus = withKnobs({ pureFocus: 0 }, () => pureVsBlend());
  const pvNoCombo = withKnobs({ comboFree: 0 }, () => pureVsBlend());
  lines.push(
    '',
    '## Stage 3 changes, before and after',
    '',
    'The first draft (a Twist costs +1 chi, no Focus, the first Fusion and Tension Bodies, Breaking Point with a free second Clash a turn) against the adopted rules (Combo, Focus, both-Twists Fusion Body, Clash-free Tension Body, Convergence on Bolts, Breaking Point second Clash once a combat).',
    '',
    '| Rules | pure mode | blend | blend / pure |',
    '|---|---:|---:|---:|',
    `| first draft | ${f(pv0.pure)} | ${f(pv0.blend)} | ${x2(pv0.blend / pv0.pure)} |`,
    `| adopted | ${f(pv.pure)} | ${f(pv.blend)} | ${x2(pv.blend / pv.pure)} |`,
    `| adopted without Focus | ${f(pvNoFocus.pure)} | ${f(pvNoFocus.blend)} | ${x2(pvNoFocus.blend / pvNoFocus.pure)} |`,
    `| adopted without Combo | ${f(pvNoCombo.pure)} | ${f(pvNoCombo.blend)} | ${x2(pvNoCombo.blend / pvNoCombo.pure)} |`,
    '',
    '| Rules | beat | enemies | damage | healing | support | defense | total |',
    '|---|---|---:|---:|---:|---:|---:|---:|',
  );
  const row = (name: string, beat: string, t: number, g: ReturnType<typeof bindingBeats>) =>
    lines.push(
      `| ${name} | ${beat} | ${t} | ${f(g.damage)} | ${f(g.heal)} | ${f(g.support)} | ${f(g.defense)} | ${f(g.total)} |`,
    );
  for (const t of [1, 3])
    for (const bd of BINDINGS)
      for (const beat of ['feature', 'body', 'apex'] as const) {
        row(
          `${bd}, first draft`,
          beat,
          t,
          withKnobs(FIRST_DRAFT, () => bindingBeats(bd, beat, t)),
        );
        row(`${bd}, adopted`, beat, t, bindingBeats(bd, beat, t));
      }
  lines.push(
    '',
    'Each Binding at the Apex (largest ratio over the 12 pairs and four Deepening layouts), first draft against adopted:',
    '',
    '| Binding | level | enemies | damage draft | damage adopted | support draft | support adopted |',
    '|---|---:|---:|---:|---:|---:|---:|',
  );
  for (const bd of BINDINGS)
    for (const lv of [11, 15, 18])
      for (const t of [1, 3]) {
        const d = withKnobs(FIRST_DRAFT, () => bandOf(lv, t, bd)),
          p = bandOf(lv, t, bd);
        lines.push(
          `| ${bd} | ${lv} | ${t} | ${x2(d.damage)} | ${x2(p.damage)} | ${x2(d.support)} | ${x2(p.support)} |`,
        );
      }
  lines.push(
    '',
    '| Deepening change | role | level | enemies | damage | healing | support |',
    '|---|---|---:|---:|---:|---:|---:|',
  );
  for (const [name, patch] of [
    ['half PB (the draft)', {}],
    ['full PB', { offenseHalfPb: 1, defenseHalfPb: 1 }],
  ] as [string, Partial<typeof WEAVER>][]) {
    for (const role of ['off', 'def'] as Role[])
      for (const lv of [11, 18])
        for (const t of [1, 3]) {
          const acc = withKnobs(patch, () => {
            const o = { damage: 0, heal: 0, support: 0 };
            for (const [a, b] of PAIRS) {
              const g = roleGain(a, b, role, lv, t);
              for (const k of Object.keys(o) as (keyof typeof o)[]) o[k] += g[k] / PAIRS.length;
            }
            return o;
          });
          lines.push(
            `| ${name} | ${role} | ${lv} | ${t} | ${x2(acc.damage)} | ${x2(acc.heal)} | ${x2(acc.support)} |`,
          );
        }
  }

  lines.push(
    '',
    '## The whole Calling against the yardsticks (largest ratio over the 12 pairs and four Deepening layouts, sustained)',
    '',
    '| Binding | level | enemies | damage | healing | support |',
    '|---|---:|---:|---:|---:|---:|',
  );
  for (const lv of FULL_LEVELS)
    for (const t of [1, 3]) {
      if (!countsFor(lv, t)) continue;
      const r = ratiosOf(null, lv, t);
      lines.push(
        `| chassis (no Calling) | ${lv} | ${t} | ${x2(r.damage)} | ${x2(r.heal)} | ${x2(r.support)} |`,
      );
    }
  for (const bd of [undefined, ...BINDINGS])
    for (const lv of FULL_LEVELS)
      for (const t of [1, 3]) {
        if (!countsFor(lv, t)) continue;
        const r = bandOf(lv, t, bd);
        lines.push(
          `| ${bd ?? 'none'} | ${lv} | ${t} | ${x2(r.damage)} | ${x2(r.heal)} | ${x2(r.support)} |`,
        );
      }
  return lines.join('\n') + '\n';
}
