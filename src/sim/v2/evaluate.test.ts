import { describe, expect, it } from 'vitest';
import { sorcerer, wizard } from '../casters';
import { fighter, monk } from '../martial';
import type { ClassModel } from '../scenario';
import { SCORE_LEVELS } from './axes';
import { loadBuilds } from './builds';
import { runAxis, type Cast, type Resources } from './engine';
import { evaluate } from './evaluate';

const builds = loadBuilds();
const byId = (id: string) => builds.find((b) => b.id === id)!;

/** Anchor builds: damage within 10% of the legacy model at every scored level, one and three enemies. */
const ANCHORS: [string, ClassModel][] = [
  ['fighter-champion', fighter],
  ['monk-open-hand', monk],
  ['sorcerer-draconic', sorcerer],
  ['wizard-evocation', wizard],
];

describe('anchor builds against the legacy models', () => {
  for (const [id, legacy] of ANCHORS)
    for (const targets of [1, 3])
      it(`${id}: sustained, burst and nova within 10% (${targets} target${targets > 1 ? 's' : ''})`, () => {
        for (const level of SCORE_LEVELS) {
          const v2 = evaluate(byId(id), { level, targets }).damage;
          const old = legacy({ level, targets, acOffset: 0 });
          for (const k of ['sustained', 'burst', 'nova'] as const)
            expect(
              Math.abs(v2[k] / old[k] - 1),
              `${id} L${level} T${targets} ${k}: v2 ${v2[k].toFixed(2)} legacy ${old[k].toFixed(2)}`,
            ).toBeLessThanOrEqual(0.1);
        }
      });
});

describe('evaluate', () => {
  it('returns finite numbers on every axis for every build, level and group size', () => {
    for (const b of builds)
      for (const level of SCORE_LEVELS)
        for (const targets of [1, 3]) {
          const r = evaluate(b, { level, targets });
          for (const v of Object.values(r.scores)) expect(Number.isFinite(v)).toBe(true);
        }
  });

  it('is deterministic', () => {
    const a = evaluate(byId('wizard-evocation'), { level: 11 });
    const b = evaluate(byId('wizard-evocation'), { level: 11 });
    expect(a).toEqual(b);
  });

  it('an armored enemy lowers damage and an unarmored one raises it (acOffset)', () => {
    const f = byId('fighter-champion');
    const base = evaluate(f, { level: 8 }).scores.damage;
    expect(evaluate(f, { level: 8, acOffset: 2 }).scores.damage).toBeLessThan(base);
    expect(evaluate(f, { level: 8, acOffset: -2 }).scores.damage).toBeGreaterThan(base);
  });

  it('area spells scale with the number of enemies, single-target attacks do not', () => {
    const w = byId('wizard-evocation');
    expect(evaluate(w, { level: 11, targets: 3 }).scores.damage).toBeGreaterThan(
      evaluate(w, { level: 11, targets: 1 }).scores.damage * 1.5,
    );
    const f = byId('fighter-champion');
    expect(evaluate(f, { level: 11, targets: 3 }).scores.damage).toBeCloseTo(
      evaluate(f, { level: 11, targets: 1 }).scores.damage,
      9,
    );
  });

  it('Champion at level 11: three attacks, Action Surge once a fight (hand check)', () => {
    // proficiency +4 and +5: +9 against AC 17 hits on 8 or better (0.65); 19-20 crits (0.1) are inside that
    const r = evaluate(byId('fighter-champion'), { level: 11 });
    const hit = 0.65;
    const strike = hit * (7.333 + 5) + 0.1 * 7.333;
    const action = 3 * strike;
    expect(r.damage.atWill).toBeCloseTo(action, 6);
    expect(r.damage.burst).toBeCloseTo(2 * action, 6);
    // two uses a day per window of six rounds, one per fight: 3 windows x 1 use over 18 rounds
    expect(r.damage.sustained).toBeCloseTo(action * (1 + 3 / 18), 6);
  });

  it('a build with no casting has no slots: mobility comes from chassis speed and features only', () => {
    const r = evaluate(byId('monk-open-hand'), { level: 18 });
    expect(r.mobility.spells).toBe(0);
    expect(r.mobility.chassis).toBe(3);
  });
});

describe('play engine', () => {
  const res = (over: Partial<Resources> = {}): Resources => ({
    slots: [],
    pact: false,
    recovery: 0,
    pools: {},
    ...over,
  });
  const cast = (over: Partial<Cast>): Cast => ({
    name: 'x',
    lane: 'action',
    slot: 0,
    cost: 1,
    conc: false,
    rounds: 1,
    laneRounds: 1,
    perRound: 1,
    ...over,
  });

  it('a free action play is worth its value every round of the day', () => {
    const r = runAxis([cast({ perRound: 7 })], res());
    expect(r).toEqual({ burst: 7, nova: 7, sustained: 7, atWill: 7 });
  });

  it('a short-rest pool gives its uses to each of the three windows', () => {
    const r = runAxis(
      [
        cast({ name: 'a', perRound: 1 }),
        cast({ name: 'p', lane: 'bonus', pool: 'k', perRound: 6 }),
      ],
      res({ pools: { k: { per: 'short', n: 2 } } }),
    );
    // 2 uses per window of 6 rounds, three windows, 18 rounds: bonus lane worth 6 on 6 of 18 rounds
    expect(r.sustained).toBeCloseTo(1 + (6 * 6) / 18, 9);
    expect(r.burst).toBe(7);
  });

  it('a long-rest pool is spent once a day', () => {
    const r = runAxis(
      [cast({ lane: 'bonus', pool: 'k', perRound: 18 })],
      res({ pools: { k: { per: 'long', n: 1 } } }),
    );
    expect(r.sustained).toBeCloseTo(1, 9);
  });

  it('a concentration spell cannot be stacked: two casts in a fight give one effect', () => {
    const c = cast({ name: 'c', slot: 1, conc: true, rounds: 3, perRound: 10 });
    const r = runAxis([c], res({ slots: [6] }), 1);
    expect(r.nova).toBeCloseTo(10, 9); // one cast, three rounds of 10
  });

  it('maxPerFight caps the uses in one fight', () => {
    const c = cast({ name: 's', lane: 'extra', pool: 'k', maxPerFight: 1, perRound: 3 });
    const r = runAxis([c], res({ pools: { k: { per: 'short', n: 2 } } }));
    expect(r.nova).toBeCloseTo(1, 9); // 3 over three rounds
  });

  it('slots are shared out by the axis share, and Arcane Recovery adds slots', () => {
    const c = cast({ slot: 1, perRound: 8 });
    const noRec = runAxis([c], res({ slots: [4] }), 0.75);
    const rec = runAxis([c], res({ slots: [4], recovery: 1 }), 0.75);
    expect(noRec.sustained).toBeCloseTo((4 * 0.75 * 8) / 18, 9);
    expect(rec.sustained).toBeCloseTo((5 * 0.75 * 8) / 18, 9);
  });

  it('pact slots return every short rest', () => {
    const c = cast({ slot: 1, perRound: 6 });
    const pact = runAxis([c], res({ slots: [2], pact: true }), 1);
    const normal = runAxis([c], res({ slots: [2], pact: false }), 1);
    expect(pact.sustained).toBeCloseTo((3 * 2 * 6) / 18, 9);
    expect(normal.sustained).toBeCloseTo((2 * 6) / 18, 9);
  });
});
