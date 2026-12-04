import { describe, expect, it } from 'vitest';
import { WEAVER, bodyTwistUses, resetWeaver } from './weaverPlays';
import { bodyBeats, peaks } from './whatIfReport';

// Measured with `fusionBodyWard` (the first text, Ward included) and without it (the trim), Fusion, mean of 12 pairs / peak over 12 pairs and four layouts.
// Body line total at L15 (OFF = stand-alone 5-chi play, ON = `bodyShared`): before 0.20/0.30 (1/3 enemies) OFF, 5.62/6.57 ON; after 0.11/0.12 OFF, 1.49/2.24 ON.
const WARD = { fusionBodyWard: true };
const shared = [false, true] as const;

describe('Fusion Body is trimmed to the Action Twists (Bolt and Blast)', () => {
  it('its value comes only from the Action lane; Tension Body keeps the Ward lane', () => {
    expect(WEAVER.fusionBodyWard).toBe(false);
    expect(bodyTwistUses('fusion')).toEqual({ action: ['twBolt', 'twBlast'], reaction: [] });
    expect(bodyTwistUses('tension').reaction).toEqual(['twWard']);
    expect(bodyTwistUses('harmony').reaction).toEqual(['twWard']);
    expect(bodyTwistUses(undefined).reaction).toEqual(['twWard']);
    WEAVER.fusionBodyWard = true;
    try {
      expect(bodyTwistUses('fusion').reaction).toEqual(['twWard']);
    } finally {
      resetWeaver();
    }
    expect(WEAVER.fusionBodyWard).toBe(false);
  });

  it('the what-if that re-adds the Ward Twist raises Fusion Body and the support peak: the trim matters', () => {
    for (const sh of shared)
      for (const t of [1, 3]) {
        const trimmed = bodyBeats('fusion', t, sh);
        const withWard = bodyBeats('fusion', t, sh, 1, WARD);
        expect(withWard.total, `line x${t} shared=${sh}`).toBeGreaterThan(trimmed.total + 0.05);
      }
    const trimmed = peaks(18, 1, 'fusion', true);
    const withWard = peaks(18, 1, 'fusion', true, 1, WARD);
    expect(withWard.support).toBeGreaterThan(trimmed.support + 0.1); // 1.72 against 1.59
    expect(peaks(15, 1, 'fusion', true, 1, WARD).support).toBeGreaterThan(
      peaks(15, 1, 'fusion', true).support + 0.1, // 1.64 against 1.53
    );
  });

  it('Fusion peaks stay under explicit ceilings (the trim)', () => {
    // measured (damage / support / healing), bodyShared OFF: L15 x1 1.38/1.40/0.39, L15 x3 1.18/1.09/0.39, L18 x1 1.38/1.42/0.38, L18 x3 1.08/1.14/0.38
    for (const [lv, t, d, s] of [
      [15, 1, 1.4, 1.42],
      [15, 3, 1.2, 1.11],
      [18, 1, 1.4, 1.44],
      [18, 3, 1.1, 1.16],
    ] as const) {
      const r = peaks(lv, t, 'fusion', false);
      expect(r.damage, `L${lv} x${t} damage`).toBeLessThan(d);
      expect(r.support, `L${lv} x${t} support`).toBeLessThan(s);
      expect(r.heal).toBeLessThan(0.45);
    }
    // measured, bodyShared ON: L15 x1 1.50/1.53/0.48, L15 x3 1.26/1.09/0.48, L18 x1 1.48/1.58/0.41, L18 x3 1.13/1.16/0.41
    for (const [lv, t, d, s] of [
      [15, 3, 1.28, 1.11],
      [18, 3, 1.15, 1.18],
    ] as const) {
      const r = peaks(lv, t, 'fusion', true);
      expect(r.damage, `L${lv} x${t} damage`).toBeLessThan(d);
      expect(r.support, `L${lv} x${t} support`).toBeLessThan(s);
    }
  });

  it('Fusion support with a free Body exceeds the band against one enemy: known (1.53 at L15, 1.58 at L18, band 1.45; was 1.64 and 1.72)', () => {
    for (const [lv, ceiling] of [
      [15, 1.55],
      [18, 1.61],
    ] as const) {
      const r = peaks(lv, 1, 'fusion', true);
      expect(r.support, `L${lv}`).toBeGreaterThan(1.45); // documents the remaining excess; flip when a further trim lands
      expect(r.support, `L${lv}`).toBeLessThan(ceiling);
      expect(r.damage, `L${lv}`).toBeLessThan(1.52); // 1.50 / 1.48: at the top of the damage band
    }
  });
});

describe('the trim leaves Harmony and Tension alone', () => {
  it('their peaks equal the previous what-if report (OFF) within 0.005', () => {
    // docs/reports/WhatIf_Report.md before the trim: [level, enemies, damage, support] with bodyShared OFF; damage re-measured in Round E2 after
    // the legacy TUNING followed Searing Bolt (1d4 -> 1 extra damage), which lowered the Weaver damage peaks by 0.02-0.07; re-measured
    // again in Round M (Searing Bolt 1 -> 2 extra damage, +0.02-0.04)
    const before = {
      harmony: [
        [15, 1, 1.376, 1.07],
        [15, 3, 1.18, 0.95],
        [18, 1, 1.359, 1.11],
        [18, 3, 1.063, 0.98],
      ],
      tension: [
        [15, 1, 1.411, 1.25],
        [15, 3, 1.205, 1.08],
        [18, 1, 1.363, 1.34],
        [18, 3, 1.089, 1.12],
      ],
    } as const;
    for (const bd of ['harmony', 'tension'] as const)
      for (const [lv, t, d, s] of before[bd]) {
        const r = peaks(lv, t, bd, false);
        expect(Math.abs(r.damage - d), `${bd} L${lv} x${t} damage`).toBeLessThan(0.005 + 1e-9);
        expect(Math.abs(r.support - s), `${bd} L${lv} x${t} support`).toBeLessThan(0.005 + 1e-9);
      }
  });
});
