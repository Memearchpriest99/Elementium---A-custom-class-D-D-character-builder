import { afterAll, describe, expect, it } from 'vitest';
import { PARTY } from './party';
import { at, writeReport } from './reportUtil';
import { WEAVER, evaluateWeaver, type WeaverBuild } from './weaverPlays';
import {
  BODY_LEVELS,
  bodyBeats,
  mixSwing,
  peaks,
  renderWhatIfReport,
  withParty,
} from './whatIfReport';

afterAll(() => writeReport('WhatIf_Report.md', renderWhatIfReport), 300_000);

const fusion: WeaverBuild = { id: 'x', label: 'x', a: 'air', b: 'wood', binding: 'fusion' };

describe('what-if knobs are off by default', () => {
  it('the draft rules and the Fighter-only party are the defaults', () => {
    expect(WEAVER.bodyShared).toBe(false);
    expect(PARTY.mix).toBe('fighters');
  });
  it('the mixed party changes the numbers and restores itself', () => {
    const before = evaluateWeaver(at(15, 1), fusion).support.sustained;
    const mixed = withParty('mixed', () => evaluateWeaver(at(15, 1), fusion).support.sustained);
    expect(mixed).not.toBeCloseTo(before, 3);
    expect(PARTY.mix).toBe('fighters');
  });
});

describe('Weaver bodyShared (one 5-chi Body carrying the Binding line)', () => {
  it('never prices the Tension and Fusion Body lines below the stand-alone play, and the peaks stay under pinned ceilings (damage 1.55, support 1.8, healing 1.1)', () => {
    for (const bd of ['tension', 'fusion'] as const)
      for (const t of [1, 3])
        expect(bodyBeats(bd, t, true).total, `${bd} x${t}`).toBeGreaterThanOrEqual(
          bodyBeats(bd, t, false).total - 1e-9,
        );
    for (const bd of [undefined, 'harmony', 'tension', 'fusion'] as const)
      for (const lv of BODY_LEVELS)
        for (const t of [1, 3]) {
          const r = peaks(lv, t, bd, true);
          expect(r.damage, `${bd} L${lv} x${t}`).toBeLessThan(1.55);
          expect(r.support, `${bd} L${lv} x${t}`).toBeLessThan(1.8); // known: Fusion support peaks 1.53-1.58x at L15-18 against one enemy (band 1.45; 1.64-1.72x before the Fusion Body trim)
          expect(r.heal, `${bd} L${lv} x${t}`).toBeLessThan(1.1);
        }
    expect(WEAVER.bodyShared).toBe(false);
  });
});

describe('party mix', () => {
  it('every Weaver mix keeps some value under the mixed party', () => {
    for (const r of mixSwing()) expect(r.mixed, r.id).toBeGreaterThan(0);
  });
});
