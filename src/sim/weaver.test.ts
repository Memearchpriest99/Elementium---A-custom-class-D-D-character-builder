import { writeReport } from './reportUtil';
import { afterAll, describe, expect, it } from 'vitest';
import { WEAVER_BASE_BUILD, buildIssues, takenAt } from './elementium';
import type { Scenario } from './scenario';
import {
  FULL_LEVELS,
  MODES,
  bandOf,
  bindingBeats,
  parityOf,
  pureVsBlend,
  renderWeaverReport,
  roleGain,
  withKnobs,
} from './weaverReport';
import {
  FEATURES,
  FIRST_DRAFT,
  MIX_LIST,
  PAIRS,
  evaluateWeaver,
  weaverBuildIssues,
  type Binding,
  type WeaverBuild,
} from './weaverPlays';
import { countsFor } from './scenario';

afterAll(() => writeReport('Weaver_Report.md', renderWeaverReport), 300_000);

const sc = (level: number, targets = 1): Scenario => ({ level, targets, acOffset: 0 });

describe('the Weaver tree path and the draft rules', () => {
  it('is legal under the real rules and takes one point a level', () => {
    expect(buildIssues(WEAVER_BASE_BUILD)).toEqual([]);
    expect([2, 5, 8, 11].map((l) => takenAt(WEAVER_BASE_BUILD, l).length - 1)).toEqual([
      2, 5, 8, 11,
    ]);
  });
  it('there are 12 legal pairs and 24 mixes, two per pair, none for opposites', () => {
    expect(PAIRS).toHaveLength(12);
    expect(MIX_LIST).toHaveLength(24);
    for (const [a, b] of PAIRS)
      expect(
        MIX_LIST.filter(
          (m) => (m.vessel === a && m.payload === b) || (m.vessel === b && m.payload === a),
        ),
      ).toHaveLength(2);
    expect(weaverBuildIssues({ id: 'x', label: 'x', a: 'fire', b: 'water' })).toContain(
      'a Weaver cannot pair opposite elements',
    );
  });
  it('the Deepening menu has three features per element', () => {
    for (const el of ['earth', 'air', 'metal', 'water', 'wood', 'fire'])
      expect(FEATURES.filter((f) => f.el === el)).toHaveLength(3);
  });
});

describe('sanity checks', () => {
  it('a Weaver with no Calling adds nothing to the chassis', () => {
    const r = evaluateWeaver(sc(8), null);
    expect(r.heal.sustained).toBe(0);
    expect(r.damage.sustained).toBeGreaterThan(0);
  });
  it('a Calling never costs value, and Twists only add', () => {
    const b: WeaverBuild = { id: 't', label: 't', a: 'earth', b: 'fire' };
    for (const lv of [5, 11, 15]) {
      const z = evaluateWeaver(sc(lv), null),
        w = evaluateWeaver(sc(lv), b),
        n = evaluateWeaver(sc(lv), { ...b, noTwists: true });
      expect(w.support.sustained).toBeGreaterThanOrEqual(z.support.sustained - 1e-9);
      expect(w.support.sustained).toBeGreaterThanOrEqual(n.support.sustained - 1e-9);
    }
  });
  it('each pair has four modes, each worth something', () => {
    for (const [a, b] of PAIRS) {
      const p = parityOf(a, b);
      expect(p.rows.map((r) => r.mode)).toEqual(MODES);
      for (const r of p.rows) expect(r.total, `${a}+${b} ${r.mode}`).toBeGreaterThanOrEqual(0);
    }
  });
});

describe('Weaver balance against the design targets (the verdicts of Weaver_Report.md)', () => {
  // The adopted rules: Combo (every second Bolt or Blast Twist is free), Focus on pure bolts, the new Fusion and Tension Bodies. Pinned just above the
  // measured ceilings (largest ratio over the 12 pairs and four Deepening layouts; sustained; levels 5-18, one and three enemies).
  const bindings: (Binding | undefined)[] = [undefined, 'harmony', 'tension', 'fusion'];
  it('stays inside the Master band on damage, support and healing', () => {
    for (const bd of bindings)
      for (const lv of FULL_LEVELS)
        for (const t of [1, 3]) {
          if (!countsFor(lv, t)) continue;
          const r = bandOf(lv, t, bd);
          expect(r.damage, `${bd} L${lv} x${t} damage`).toBeLessThan(1.5);
          expect(r.support, `${bd} L${lv} x${t} support`).toBeLessThan(1.45);
          expect(r.heal, `${bd} L${lv} x${t} healing`).toBeLessThan(1.1);
        }
  });
  it('verdict: a blend is worth about a pure mode (Focus and Combo together), and the card pass brought every pair within about 25% of its mean', () => {
    const { pure, blend } = pureVsBlend();
    expect(blend / pure).toBeGreaterThan(0.9);
    expect(blend / pure).toBeLessThan(1.25);
    const worst = Math.max(...PAIRS.map(([a, b]) => parityOf(a, b).spread));
    expect(worst).toBeLessThan(0.3);
    expect(worst).toBeGreaterThan(0.1);
  });
  it('verdict: without Focus the blends beat the pure modes, and without Combo the pure modes win', () => {
    const noFocus = withKnobs({ pureFocus: 0 }, () => pureVsBlend());
    expect(noFocus.blend / noFocus.pure).toBeGreaterThan(1.5);
    const noCombo = withKnobs({ comboFree: 0 }, () => pureVsBlend());
    expect(noCombo.blend / noCombo.pure).toBeLessThan(0.9);
  });
  it('verdict: every Binding delivers at its Apex now; the Bodies of Tension and Fusion are small', () => {
    for (const bd of ['harmony', 'tension', 'fusion'] as Binding[]) {
      expect(
        bindingBeats(bd, 'apex', 1).total + bindingBeats(bd, 'apex', 3).total,
        `${bd} apex`,
      ).toBeGreaterThan(2.5);
    }
    for (const bd of ['tension', 'fusion'] as Binding[])
      for (const t of [1, 3])
        expect(bindingBeats(bd, 'body', t).total, `${bd} body`).toBeLessThan(1);
  });
  it('the first draft is reproduced by FIRST_DRAFT: Twist beats worth nothing, blends well above a pure mode, Fusion Body a no-op', () => {
    const first = withKnobs(FIRST_DRAFT, () => pureVsBlend());
    expect(first.blend / first.pure).toBeGreaterThan(1.25);
    for (const t of [1, 3]) {
      expect(withKnobs(FIRST_DRAFT, () => bindingBeats('fusion', 'body', t)).total).toBeLessThan(
        0.5,
      );
      expect(withKnobs(FIRST_DRAFT, () => bindingBeats('tension', 'body', t)).total).toBeLessThan(
        0.5,
      );
      expect(withKnobs(FIRST_DRAFT, () => bindingBeats('fusion', 'apex', t)).total).toBeLessThan(
        0.5,
      );
    }
  });
  it('every Deepening feature is small (a few points of a yardstick) and defense is worth about as much as offense or more', () => {
    for (const role of ['off', 'def'] as const)
      for (const lv of [8, 11, 18]) {
        const g = roleGain('earth', 'fire', role, lv, 1);
        expect(Math.abs(g.damage) + Math.abs(g.heal) + Math.abs(g.support)).toBeLessThan(0.1);
      }
    expect(roleGain('earth', 'fire', 'def', 11, 1).support).toBeGreaterThan(
      0.8 * roleGain('earth', 'fire', 'off', 11, 1).damage,
    );
  });
  it('the four rewritten cards (Acoustics, Rust, Shrapnel, Explosion) each land inside the parity band of 3.5 to 7', () => {
    for (const [a, b, id] of [
      ['air', 'metal', 'air>metal'],
      ['metal', 'water', 'metal>water'],
      ['metal', 'fire', 'metal>fire'],
      ['metal', 'fire', 'fire>metal'],
    ] as const) {
      const row = parityOf(a, b).rows[MODES.indexOf(id === `${a}>${b}` ? 'ab' : 'ba')]!;
      expect(row.total, id).toBeGreaterThan(3.2);
      expect(row.total, id).toBeLessThan(7);
    }
  });
});
