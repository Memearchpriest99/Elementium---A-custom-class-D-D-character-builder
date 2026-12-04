import { describe, expect, it } from 'vitest';
import { loadBuilds } from './builds';
import { runAxis, type Cast, type Resources } from './engine';
import { assertBuild, evaluate } from './evaluate';
import { BuildSchema, type Build } from './spec';

/** The core-engine redesign (docs/sim-v2.md, docs/sim-findings/v2-core-fixes.md): uses, pool shares, needs, survivability, weapon ability. */
const builds = loadBuilds();
const byId = (id: string) => builds.find((b) => b.id === id)!;

const res = (over: Partial<Resources> = {}): Resources => ({
  slots: [],
  pact: false,
  recovery: 0,
  pools: {},
  ...over,
});
const cast = (over: Partial<Cast>): Cast => ({
  name: 'x',
  lane: 'free',
  slot: 0,
  cost: 1,
  conc: false,
  rounds: 1,
  laneRounds: 1,
  perRound: 1,
  ...over,
});

describe('uses: maxPerFight and pools mean uses everywhere', () => {
  it('atWill honours maxPerFight: a capped free rider is worth its uses a fight, not every round', () => {
    const r = runAxis([cast({ perRound: 6, maxPerFight: 1 })], res());
    expect(r.atWill).toBeCloseTo(6 / 3, 9);
    expect(r.sustained).toBeCloseTo(6 / 3, 9);
    expect(r.burst).toBe(6); // round 1 uses it
    expect(runAxis([cast({ perRound: 6 })], res()).atWill).toBe(6);
  });

  it('a capped action-lane cast is not at will every round either', () => {
    const r = runAxis(
      [
        cast({ lane: 'action', perRound: 9, maxPerFight: 1 }),
        cast({ name: 'y', lane: 'action', perRound: 2 }),
      ],
      res(),
    );
    expect(r.atWill).toBeCloseTo((9 + 2 + 2) / 3, 9);
  });

  it('a free rider with a pool is a use: n counts uses, one per round, and nothing is at will', () => {
    const r = runAxis(
      [cast({ pool: 'k', perRound: 5 })],
      res({ pools: { k: { per: 'long', n: 4 } } }),
    );
    expect(r.sustained).toBeCloseTo((4 * 5) / 18, 9);
    expect(r.atWill).toBe(0);
  });

  it('a lasting free feature with a pool is one use for the whole effect', () => {
    const r = runAxis(
      [cast({ pool: 'k', rounds: 3, perRound: 5 })],
      res({ pools: { k: { per: 'long', n: 2 } } }),
    );
    expect(r.sustained).toBeCloseTo((2 * 3 * 5) / 18, 9);
  });
});

describe('needs: riders that apply only on rounds with the action type', () => {
  it('a rider that needs the Attack does not apply on rounds the action went to a spell', () => {
    const attack = cast({
      name: 'Attack',
      lane: 'action',
      kind: 'attack',
      perRound: 10,
      maxPerFight: 2,
    });
    const spell = cast({ name: 'Bolt', lane: 'action', kind: 'spell', perRound: 6 });
    const rider = cast({ name: 'Strike', perRound: 4, needs: 'attack' });
    const r = runAxis([attack, spell, rider], res(), 1, 'attack');
    expect(r.atWill).toBeCloseTo((2 * 14 + 6) / 3, 9); // two Attack rounds with the rider, one spell round
  });

  it('an empty action lane is the default action', () => {
    const rider = cast({ name: 'Strike', perRound: 4, needs: 'attack' });
    expect(runAxis([rider], res(), 1, 'attack').atWill).toBe(4);
    expect(runAxis([rider], res(), 1, 'spell').atWill).toBe(0);
    expect(runAxis([rider], res(), 1).atWill).toBe(0);
  });

  it('a rider that needs a spell applies on spell rounds; bonus-free needs the bonus action unspent', () => {
    const spell = cast({ name: 'Bolt', lane: 'action', kind: 'spell', perRound: 6 });
    const needSpell = cast({ name: 'Quick', perRound: 2, needs: 'spell' });
    expect(runAxis([spell, needSpell], res(), 1, 'attack').atWill).toBe(8);
    const bonus = cast({ name: 'Off-hand', lane: 'bonus', perRound: 5, maxPerFight: 1 });
    const idle = cast({ name: 'Idle', perRound: 3, needs: 'bonus-free' });
    expect(runAxis([bonus, idle], res(), 1).atWill).toBeCloseTo((5 + 3 + 3) / 3, 9);
  });

  it('the migrated riders (Divine Strike, War Priest, Eldritch Strike, Improved Divine Smite) all need the Attack', () => {
    for (const b of builds)
      for (const f of b.features)
        if (
          ['Divine Strike', 'War Priest', 'Eldritch Strike', 'Improved Divine Smite'].includes(
            f.name,
          )
        )
          expect(f.needs, `${b.id} ${f.name}`).toBe('attack');
  });
});

describe('evaluate features of the redesign', () => {
  const base = (over: object = {}): Build =>
    BuildSchema.parse({
      id: 'probe',
      class: 'Fighter',
      subclass: 'probe',
      source: 'PHB',
      chassis: {
        hitDie: 10,
        mainAbility: 'str',
        ac: 16,
        saves: ['str', 'con'],
        attacks: 1,
        weapon: { die: 7 },
      },
      ...over,
    });
  const chassisOf = (over: object) => ({ ...base().chassis, ...over });
  const surv = (b: Build, level = 11) => evaluate(b, { level }).scores.survivability;

  it('survivability is an effective-hit-point measure: AC and hit points multiply, a cut multiplies, a flat feature adds', () => {
    const plain = surv(base());
    const r = evaluate(base(), { level: 11 }).survival;
    expect(r.ehp).toBeCloseTo((r.hpTerm + r.features) / (r.acFactor * (1 - r.cut)), 9);
    const heavy = evaluate(base({ chassis: chassisOf({ ac: 20 }) }), { level: 11 }).survival;
    expect(heavy.ehp / r.ehp).toBeCloseTo(r.acFactor / heavy.acFactor, 6);
    const resist = base({
      features: [{ name: 'R', cut: '0.45', source: 'test resistance', per: {} }],
    });
    const withCut = evaluate(resist, { level: 11 }).survival;
    expect(withCut.cut - r.cut).toBeCloseTo(0.45, 9);
    expect(surv(resist) / plain).toBeCloseTo((1 - r.cut) / (1 - withCut.cut), 9);
    expect(surv(base({ chassis: chassisOf({ hpPerLevel: 1 }) }))).toBeGreaterThan(plain);
  });

  it('a prevention feature has no half-of-incoming ceiling per feature; the global ceiling (90% of the damage taken) is only reached by absurd stacking', () => {
    const withValue = (v: string) =>
      base({ features: [{ name: 'P', per: { survivability: v }, source: 'test' }] });
    const feat = (v: string) => evaluate(withValue(v), { level: 11 }).survival.features;
    const half = feat('incoming * 0.5');
    const most = feat('incoming * 0.8');
    expect(most).toBeGreaterThan(half * 1.5); // the old half cap would have flattened both
    const inc = evaluate(base(), { level: 11 }).detail.survivability.sustained;
    expect(inc).toBe(0);
    const taken = feat('incoming * 0.9') / 0.9; // linear below the ceiling
    expect(feat('incoming * 5')).toBeCloseTo(taken * 0.9 * (1 / 1), 6);
    expect(feat('incoming * 50')).toBeCloseTo(feat('incoming * 5'), 9);
  });

  it('the subclasses differ: heavy armor and shields beat cloth, the old identical Monk and Rogue no longer tie', () => {
    expect(surv(byId('cleric-forge'))).toBeGreaterThan(surv(byId('wizard-evocation')) * 2);
    expect(surv(byId('monk-open-hand'))).not.toBeCloseTo(surv(byId('rogue-thief')), 0);
    expect(surv(byId('paladin-ancients'))).toBeGreaterThan(surv(byId('paladin-crown')));
  });

  it('a shared pool is split between the axes of its plays, not spent in full on each', () => {
    const features = (share: object) => [
      {
        name: 'Dice',
        lane: 'bonus',
        pool: 'dice',
        per: { damage: '10', control: '10' },
        source: 'test',
        ...share,
      },
    ];
    const pools = { pools: [{ id: 'dice', per: 'long', n: '6' }] };
    const attackOnly = evaluate(base(), { level: 8 }).scores.damage;
    const at = (fs: object[]) => {
      const s = evaluate(base({ resources: pools, features: fs }), { level: 8 }).scores;
      return { ...s, damage: s.damage - attackOnly }; // the pool part of the damage
    };
    const one = at(features({}));
    const split = at(features({ poolShare: { damage: 1, control: 1 } }));
    // one play without a poolShare serves both axes in one use; declared, each axis gets half of the six dice
    expect(split.damage).toBeCloseTo(one.damage / 2, 6);
    expect(split.control).toBeCloseTo(one.control / 2, 6);
    const weighted = at(features({ poolShare: { damage: 3, control: 1 } }));
    expect(weighted.damage).toBeCloseTo((one.damage * 3) / 4, 6);
    expect(weighted.control).toBeCloseTo(one.control / 4, 6);
    // two plays of one pool split it, features of one `play` stay together
    const two = at([
      { name: 'A', lane: 'bonus', pool: 'dice', per: { damage: '10' }, source: 'test' },
      { name: 'B', lane: 'reaction', pool: 'dice', per: { control: '10' }, source: 'test' },
    ]);
    expect(two.damage).toBeCloseTo(one.damage / 2, 6);
    const together = at([
      { name: 'A', lane: 'bonus', pool: 'dice', play: 'x', per: { damage: '10' }, source: 'test' },
      {
        name: 'B',
        lane: 'reaction',
        pool: 'dice',
        play: 'x',
        per: { control: '10' },
        source: 'test',
      },
    ]);
    expect(together.damage).toBeCloseTo(one.damage, 6);
    expect(together.control).toBeCloseTo(one.control, 6);
  });

  it('weapon.mod and chassis.castMod: the weapon ability and the save DC are independent of the main modifier', () => {
    const l = (o: object) => evaluate(base(o), { level: 11 });
    const std = l({});
    const weak = l({ chassis: chassisOf({ weapon: { die: 7, mod: 1 } }) });
    expect(weak.damage.atWill).toBeLessThan(std.damage.atWill);
    // 3 attacks at level 11: the bonus drops by 4 on each, so does the damage
    expect(weak.damage.atWill).toBeCloseTo(
      std.damage.atWill - 3 * (std.damage.atWill / 3 - weak.damage.atWill / 3),
      6,
    );
    const dcFeature = [{ name: 'S', per: { control: 'pFail * 10' }, source: 'test' }];
    const hi = l({ features: dcFeature, chassis: chassisOf({ castMod: 5 }) });
    const lo = l({ features: dcFeature });
    expect(hi.scores.control).toBeGreaterThan(lo.scores.control);
  });

  it('free subclass cantrips ("0x") are not counted against the cantrips known; Mystic Arcanum is a long-rest use from level 11', () => {
    const wiz = (spells: object) =>
      base({
        class: 'Wizard',
        chassis: { hitDie: 6, mainAbility: 'int', ac: 12, saves: ['int', 'wis'] },
        resources: {
          casting: { class: 'Wizard', progression: 'full', ability: 'int', cantrips: 1 },
        },
        spells,
      });
    const few = evaluate(wiz({ '0': ['Fire Bolt', 'Ray of Frost'] }), { level: 5 }).utility
      .cantrips;
    const free = evaluate(wiz({ '0': ['Fire Bolt', 'Ray of Frost'], '0x': ['Light'] }), {
      level: 5,
    }).utility.cantrips;
    expect(free).toBeGreaterThan(few);
    const lock = (spells: object) =>
      base({
        class: 'Warlock',
        chassis: { hitDie: 8, mainAbility: 'cha', ac: 12, saves: ['wis', 'cha'] },
        resources: { casting: { class: 'Warlock', progression: 'pact', ability: 'cha' } },
        spells,
      });
    const none = lock({ '1': ['Hex'], '5': ['Hold Monster'] });
    const arc = lock({
      '1': ['Hex'],
      '5': ['Hold Monster'],
      '6': ['Disintegrate'],
      '9': ['Foresight'],
    });
    expect(() => assertBuild(arc, { spellRules: false })).not.toThrow();
    expect(evaluate(arc, { level: 10 }).scores.damage).toBe(
      evaluate(none, { level: 10 }).scores.damage,
    );
    expect(evaluate(arc, { level: 11 }).scores.damage).toBeGreaterThan(
      evaluate(none, { level: 11 }).scores.damage,
    );
  });
});

describe('pass 2: concentration, subsets and single-target locks', () => {
  it('two concentration locks in one fight never stack: one runs at a time (Hold Person then Banishment)', () => {
    const hold = cast({ name: 'Hold', lane: 'action', conc: true, rounds: 3, perRound: 30 });
    const banish = cast({ name: 'Banish', lane: 'action', conc: true, rounds: 3, perRound: 40 });
    const r = runAxis([hold, banish], res());
    // the better one for the three rounds; the other cannot start while concentration lasts
    expect(r.atWill).toBeCloseTo(40, 9);
    expect(runAxis([hold], res()).atWill).toBeCloseTo(30, 9);
  });

  it('a cast that only costs slots on this axis is dropped: the axis never loses by listing it', () => {
    const big = cast({ name: 'Big', lane: 'action', slot: 1, perRound: 30, conc: true, rounds: 3 });
    const counter = cast({ name: 'Counter', lane: 'reaction', slot: 1, perRound: 5 });
    const resources = res({ slots: [3] });
    const without = runAxis([big], resources, 1).sustained;
    const both = runAxis([big, counter], resources, 1).sustained;
    expect(both).toBeGreaterThanOrEqual(without - 1e-9);
  });
});
