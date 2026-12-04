import { writeReport } from './reportUtil';
import { afterAll, afterEach, describe, expect, it } from 'vitest';
import { newCharacter } from '../core/character/character';
import { spiritRank } from '../core/character/callingSpirit';
import { loadGameData } from '../data';
import {
  SPIRIT_BASE_BUILD,
  SPIRIT_BOTH_BUILD,
  SPIRIT_DARK_BUILD,
  SPIRIT_LIGHT_BUILD,
  buildIssues,
  takenAt,
} from './elementium';
import { LEVELS, type Scenario } from './scenario';
import {
  MIX_LIST,
  SPIRIT,
  evaluateSpirit,
  rankOf,
  resetSpirit,
  spiritBuildIssues,
  type SpiritBuild,
} from './spiritPlays';
import {
  MASTERY_ROUTES,
  SPIRIT_BUILDS,
  UTILITY_NODES,
  damageYard,
  mixBuild,
  mixGain,
  nodeReach,
  renderSpiritReport,
  sixMean,
} from './spiritReport';

afterAll(() => writeReport('Spirit_Report.md', renderSpiritReport));

const sc = (level: number, targets = 1): Scenario => ({ level, targets, acOffset: 0 });
const builds = SPIRIT_BUILDS.filter((b): b is SpiritBuild => !!b);
const dawn = builds.find((b) => b.id === 'dawn-lotus')!;
const dusk = builds.find((b) => b.id === 'dusk-hellfire')!;
const twilight = builds.find((b) => b.id === 'twilight')!;

describe('the Spirit tree path and the draft rules', () => {
  it('is legal under the real rules and takes a point every third level more than the baseline', () => {
    expect(buildIssues(SPIRIT_BASE_BUILD)).toEqual([]);
    expect([2, 5, 8, 11].map((l) => takenAt(SPIRIT_BASE_BUILD, l).length - 1)).toEqual([
      2, 6, 10, 14,
    ]);
  });
  it('the Light and Dark mastery routes are legal under the real rules, and reach the hub or the first crescent node by level 11', () => {
    expect(buildIssues(SPIRIT_LIGHT_BUILD)).toEqual([]);
    expect(buildIssues(SPIRIT_DARK_BUILD)).toEqual([]);
    expect(buildIssues(SPIRIT_BOTH_BUILD)).toEqual([]);
    expect(takenAt(SPIRIT_LIGHT_BUILD, 8)).toContain('element-light-sun-0');
    expect(takenAt(SPIRIT_LIGHT_BUILD, 11)).toContain('element-light-sun-1');
    expect(takenAt(SPIRIT_DARK_BUILD, 11)).toContain('element-dark-crescent-3');
  });
  it('Rank counts picks of the side, +1 from the Turning (Twilight: both sides)', () => {
    expect([3, 7, 10, 14].map((l) => rankOf(dawn, 'light', l))).toEqual([1, 2, 3, 4]);
    expect([3, 7, 10, 14].map((l) => rankOf(dawn, 'dark', l))).toEqual([0, 0, 0, 0]);
    expect([3, 7, 10, 14].map((l) => rankOf(twilight, 'light', l))).toEqual([1, 1, 2, 3]);
    expect([3, 7, 10, 14].map((l) => rankOf(twilight, 'dark', l))).toEqual([0, 1, 2, 2]);
  });
  it('every report build is legal, and the Turning and mix gates are enforced', () => {
    for (const b of builds) expect(spiritBuildIssues(b), b.id).toEqual([]);
    expect(spiritBuildIssues({ ...dawn, picks: ['dark', 'dark', 'light'] })).toContain(
      'Dawn needs at least as many Light picks as Dark',
    );
    expect(spiritBuildIssues({ ...dawn, turning: 'twilight' })).toContain(
      'Twilight needs an even split',
    );
    expect(spiritBuildIssues({ ...dawn, mix: 'hellfire' }).length).toBeGreaterThan(0);
  });
  it('there are 24 mixes, two per element and side', () => {
    expect(MIX_LIST).toHaveLength(24);
    for (const side of ['light', 'dark'])
      for (const el of ['earth', 'fire', 'metal', 'water', 'wood', 'air'])
        expect(MIX_LIST.filter((m) => m.side === side && m.element === el)).toHaveLength(2);
  });
});

describe('sanity checks (hand-verifiable numbers)', () => {
  it('a Spirit with no Calling adds nothing to the chassis: no healing, no support beyond the Ward', () => {
    const r = evaluateSpirit(sc(8), null);
    expect(r.heal.sustained).toBe(0);
    expect(r.damage.sustained).toBeGreaterThan(0);
  });
  it('at level 5 Dawn (Rank 1) heals 1d4 x 0.8 on a hitting bolt, plus Benediction', () => {
    const r = evaluateSpirit(sc(5), dawn);
    expect(r.heal.atWill).toBeGreaterThan(0.5);
    expect(r.heal.atWill).toBeLessThan(2.5 * 0.8 + 1e-9);
  });
  it('on the chassis, Dusk strikers out-damage the Dawn healer and Dawn out-heals Dusk at every level from 5 (the mastery routes are checked below)', () => {
    const bare = (b: SpiritBuild) => ({ ...b, tree: 'none' as const });
    for (const l of LEVELS.filter((x) => x >= 5)) {
      expect(evaluateSpirit(sc(l), bare(dusk)).damage.sustained, `L${l}`).toBeGreaterThan(
        evaluateSpirit(sc(l), bare(dawn)).damage.sustained,
      );
      expect(evaluateSpirit(sc(l), bare(dawn)).heal.sustained, `L${l}`).toBeGreaterThan(
        evaluateSpirit(sc(l), bare(dusk)).heal.sustained,
      );
    }
  });
});

describe('Spirit balance against the design targets', () => {
  // The bands: damage 1.45x the mean of the four, healing and support 1.45x the mean of the six, sustained, levels 5-18, one and three
  // enemies. They are checked on the report builds and on every one of the 24 mixes on the build that leans toward its side (with the
  // second taste and Equilibrium on), so a change to any mix or to the Aspect shows up here. Two tiers: the chassis alone (`tree: 'none'`,
  // the Calling is tuned to this) and with the Light or Dark mastery nodes of the tree, which is the verdict (see below).
  const BAND = 1.45;
  const lean = (
    side: 'light' | 'dark',
    mix: string,
    tree: 'none' | 'light' | 'dark',
  ): SpiritBuild => ({
    ...mixBuild(side, mix),
    tree,
    noEquilibrium: false,
    taste: side === 'light' ? 'water' : 'fire',
    tasteSide: side,
  });
  const rowsFor = (mastery: boolean): SpiritBuild[] => [
    ...builds.map((b) => (mastery ? b : { ...b, tree: 'none' as const })),
    ...MIX_LIST.map((m) => lean(m.side, m.id, mastery ? m.side : 'none')),
  ];
  // With the Light or Dark mastery nodes the band is higher, on purpose (decided with the user, who then asked for the first 3.4x support to be
  // tuned down; the nodes were trimmed to this): a Spirit that reaches the mastery clump is meant to be a specialist. These are the measured ceilings (damage 1.73x, healing 1.42x, support 2.19x) with a little headroom, so the
  // test catches drift, not design.
  const MASTERY_BAND = { damage: 1.8, heal: 1.5, support: 2.3 };
  const checkBands = (mastery: boolean, targets: number) => {
    const band = mastery ? MASTERY_BAND : { damage: BAND, heal: BAND, support: BAND };
    for (const b of rowsFor(mastery))
      for (const l of LEVELS.filter((x) => x >= 5)) {
        const r = evaluateSpirit(sc(l, targets), b);
        const tag = `${b.id} L${l}`;
        expect(r.damage.sustained / damageYard(l, targets), `${tag} damage`).toBeLessThan(
          band.damage,
        );
        expect(r.heal.sustained / sixMean('heal', l, targets), `${tag} healing`).toBeLessThan(
          band.heal,
        );
        expect(r.support.sustained / sixMean('support', l, targets), `${tag} support`).toBeLessThan(
          band.support,
        );
      }
  };
  for (const targets of [1, 3]) {
    it(`chassis only: no build or mix is over ${BAND}x on damage, healing or support from level 5 (${targets === 1 ? 'one enemy' : 'three enemies'})`, () =>
      checkBands(false, targets));
    it(`with the mastery nodes: damage under ${MASTERY_BAND.damage}x, healing under ${MASTERY_BAND.heal}x, support under ${MASTERY_BAND.support}x (${targets === 1 ? 'one enemy' : 'three enemies'})`, () =>
      checkBands(true, targets));
  }
  it('no mix is dead: each adds at least 5% of a yardstick (or a quarter of a hit-point loss) on some axis at level 11 or 15, one enemy', () => {
    // durability saturates from level 14 (known issue), so the defensive mixes are judged at level 11 too
    for (const m of MIX_LIST) {
      const best = Math.max(
        ...[11, 15].map((l) => {
          const g = mixGain(m.id, l, 1);
          return Math.max(
            g.damage / damageYard(l, 1),
            g.heal / sixMean('heal', l, 1),
            g.support / sixMean('support', l, 1),
            g.loss * 4,
          );
        }),
      );
      expect(best, m.id).toBeGreaterThan(0.05);
    }
  });
  it('the chassis loses 14-19% of its hit points in a three-round fight at levels 15-18 (the defenders 15-20%): Elemental Body is once a fight, so durability no longer saturates', () => {
    for (const l of [15, 18])
      expect(evaluateSpirit(sc(l), null).defense.fightLoss, `L${l}`).toBeGreaterThan(0.1);
  });
});

describe('the level 15 jump of the original draft, and the first-bolt-only fix now applied', () => {
  const ratio = (b: SpiritBuild, l: number, axis: 'damage' | 'heal') =>
    evaluateSpirit(sc(l), b)[axis].sustained /
    (axis === 'damage' ? damageYard(l, 1) : sixMean('heal', l, 1));
  afterEach(resetSpirit);
  it('the original wording (every bolt, every creature) made Zenith heal over 3.5x the mean of the six and Nadir plus Hellfire deal about 3x the damage mean at level 15', () => {
    Object.assign(SPIRIT, {
      apexEveryBolt: true,
      mixEveryBolt15: true,
      zenithOthers: 1,
      aspectShape: 'dice',
      mixRiderPb: true,
    });
    expect(ratio(dawn, 15, 'heal')).toBeGreaterThan(3.5);
    expect(ratio(dusk, 15, 'damage')).toBeGreaterThan(2.5);
  });
  it('with the riders on the first bolt only (the defaults), putting the Apex rider back on every bolt adds over a fifth to Dusk at level 15 and the Hellfire rider over 5%', () => {
    const bare = { ...dusk, tree: 'none' as const };
    const base = ratio(bare, 15, 'damage');
    expect(base).toBeLessThan(1.45);
    Object.assign(SPIRIT, { apexEveryBolt: true });
    expect(ratio(bare, 15, 'damage')).toBeGreaterThan(base * 1.2);
    resetSpirit();
    Object.assign(SPIRIT, { mixEveryBolt15: true });
    expect(ratio(bare, 15, 'damage')).toBeGreaterThan(base * 1.05);
  });
  it('Zenith as "first bolt, everyone" or as "every bolt, one creature" both land Dawn near 1.4-1.8x the six-mean healing at level 15 with a Light mix', () => {
    const lightning = builds.find((b) => b.id === 'dawn-lightning')!;
    expect(ratio(lightning, 15, 'heal')).toBeLessThan(1.8);
    Object.assign(SPIRIT, { zenithAll: false, apexEveryBolt: true });
    expect(ratio(lightning, 15, 'heal')).toBeLessThan(1.4);
  });
});

describe('Twilight Apex (Eclipse)', () => {
  afterEach(resetSpirit);
  const neutral: SpiritBuild = {
    id: 'twilight-neutral',
    label: 'Twilight',
    picks: ['light', 'dark', 'light'],
    turning: 'twilight',
    tasteSide: 'light',
    noEquilibrium: true,
  };
  it('as first drafted (no Rank bonus, no reach) its riders are worth about 5 damage + 6 healing a round at level 15, against about 30 for Zenith', () => {
    Object.assign(SPIRIT, {
      eclipseRank: 0,
      eclipseOthers: 0,
      zenithOthers: 1,
      aspectShape: 'dice',
    });
    const p = evaluateSpirit(sc(15), neutral).pair;
    expect(p.damage).toBeCloseTo(5, 0);
    expect(p.heal).toBeCloseTo(6, 0);
    expect(
      evaluateSpirit(sc(15), { ...neutral, picks: ['light', 'light', 'light'], turning: 'dawn' })
        .pair.heal,
    ).toBeGreaterThan(25);
  });
  it('now it is worth about 7 damage + 14 healing, more than half and less than 80% of Zenith', () => {
    const p = evaluateSpirit(sc(15), neutral).pair;
    const z = evaluateSpirit(sc(15), {
      ...neutral,
      picks: ['light', 'light', 'light'],
      turning: 'dawn',
    }).pair.heal;
    expect(p.damage).toBeGreaterThan(5.5);
    expect(p.heal).toBeGreaterThan(0.5 * z);
    expect(p.heal).toBeLessThan(0.8 * z);
  });
  it('a neutral Twilight stays inside the bands: damage under 1.45x and healing under 1.4x from level 15', () => {
    for (const l of [15, 18]) {
      expect(evaluateSpirit(sc(l), neutral).damage.sustained / damageYard(l, 1)).toBeLessThan(1.45);
      expect(evaluateSpirit(sc(l), neutral).heal.sustained / sixMean('heal', l, 1)).toBeLessThan(
        1.4,
      );
    }
  });
});

describe('the Mantles (level 14 pick) are a nova play', () => {
  afterEach(resetSpirit);
  it('Dawnlight lifts a Dawn Spirit (no mix) three-round healing at level 15 by over 20% and leaves the day-long ratio within 0.1', () => {
    const bare: SpiritBuild = { ...dawn, mix: undefined, taste: undefined };
    const on = evaluateSpirit(sc(15), bare);
    Object.assign(SPIRIT, { mantlePerRank: 0 });
    const off = evaluateSpirit(sc(15), bare);
    expect(on.heal.nova / off.heal.nova).toBeGreaterThan(1.2);
    expect(Math.abs(on.heal.sustained - off.heal.sustained) / sixMean('heal', 15, 1)).toBeLessThan(
      0.1,
    );
  });
  it('Duskveil lifts a Dusk Spirit three-round damage at level 15 and hurts at most two creatures', () => {
    // on the chassis: with the mastery nodes Eclipse takes the Bonus Action in the opening rounds, and Body is a Bonus Action too
    const bare = { ...dusk, tree: 'none' as const };
    const on = evaluateSpirit(sc(15, 5), bare);
    Object.assign(SPIRIT, { duskveilPerRank: 0 });
    expect(on.damage.nova).toBeGreaterThan(evaluateSpirit(sc(15, 5), bare).damage.nova);
    resetSpirit();
    Object.assign(SPIRIT, { duskveilCap: Infinity });
    expect(evaluateSpirit(sc(15, 5), bare).damage.nova).toBeGreaterThan(on.damage.nova);
  });
});

describe('the mastery nodes', () => {
  afterEach(resetSpirit);
  const light = builds.find((b) => b.id === 'dawn-lotus')!;
  const dark = builds.find((b) => b.id === 'dusk-hellfire')!;
  it('Verdict adds damage and Searing Mark adds support to a Light Spirit at level 11', () => {
    const on = evaluateSpirit(sc(11), light);
    Object.assign(SPIRIT, { skipNodes: ['element-light-sun-1'] });
    expect(on.damage.sustained).toBeGreaterThan(evaluateSpirit(sc(11), light).damage.sustained + 3);
    Object.assign(SPIRIT, { skipNodes: ['element-ring-light-1'] });
    expect(on.support.sustained).toBeGreaterThan(
      evaluateSpirit(sc(11), light).support.sustained + 3,
    );
  });
  it('Eclipse adds damage to a Dark Spirit against three enemies at level 15, and Soul Siphon gives it healing', () => {
    const on = evaluateSpirit(sc(15, 3), dark);
    Object.assign(SPIRIT, { skipNodes: ['element-dark-crescent-3'] });
    expect(on.damage.sustained).toBeGreaterThan(evaluateSpirit(sc(15, 3), dark).damage.sustained);
    resetSpirit();
    Object.assign(SPIRIT, { skipNodes: ['element-dark-crescent-0'] });
    expect(on.heal.sustained).toBeGreaterThan(evaluateSpirit(sc(15, 3), dark).heal.sustained);
  });
  it('a node scale of 0 removes a node and 1 leaves it as written', () => {
    const on = evaluateSpirit(sc(11), light).damage.sustained;
    Object.assign(SPIRIT, { nodeScale: { 'element-light-sun-1': 0 } });
    const off = evaluateSpirit(sc(11), light).damage.sustained;
    Object.assign(SPIRIT, { skipNodes: [], nodeScale: {} });
    expect(off).toBeLessThan(on);
    expect(evaluateSpirit(sc(11), light).damage.sustained).toBeCloseTo(on, 9);
  });
  it('disadvantage does not stack: with Poison, Gloom Bolts and Gloom Volley all giving it, the three together add less support than each does alone', () => {
    const poisoned = { ...dark, mix: 'poison' };
    const support = (skip: string[]) => {
      Object.assign(SPIRIT, { skipNodes: skip });
      const v = evaluateSpirit(sc(18), poisoned).support.sustained;
      resetSpirit();
      return v;
    };
    const GB = 'element-ring-dark-1',
      GV = 'element-dark-crescent-1';
    const all = support([]);
    const none = support([GB, GV]);
    const gbAlone = support([GV]) - none;
    const gvAlone = support([GB]) - none;
    expect(all - none).toBeLessThan(gbAlone + gvAlone - 0.2);
  });
});

describe('the mastery routes, after the trims', () => {
  afterEach(resetSpirit);
  const light = builds.find((b) => b.id === 'dawn-lightning')!;
  const dark = builds.find((b) => b.id === 'dusk-hellfire')!;
  const lead = (l: number, targets: number) =>
    (evaluateSpirit(sc(l, targets), dark).damage.sustained -
      evaluateSpirit(sc(l, targets), light).damage.sustained) /
    damageYard(l, targets);
  it('the Dark route leads the Light route on damage, by a little: level 11 about even, levels 15 and 18 by 0.05-0.3 of the damage mean', () => {
    expect(lead(11, 1)).toBeGreaterThan(-0.03);
    for (const l of [15, 18]) {
      expect(lead(l, 1), `L${l}`).toBeGreaterThan(0.05);
      expect(lead(l, 1), `L${l}`).toBeLessThan(0.3);
    }
    for (const l of [11, 15, 18]) expect(lead(l, 3), `three enemies L${l}`).toBeGreaterThan(0);
  });
  it('no combat node is dead: every mastery node on the three routes except the utility ones moves something by at least 0.05', () => {
    for (const { build, route } of MASTERY_ROUTES) {
      for (const id of takenAt(route, 18).filter(
        (x) => x.startsWith('element-') && !UTILITY_NODES.includes(x),
      )) {
        expect(nodeReach(build, id), `${build.id} ${id}`).toBeGreaterThanOrEqual(0.05);
      }
    }
  });
  it('the utility nodes are the ones with no combat number: Dawnfall, Master of Light, Resplendent, Radiant Body, Master of Darkness, Umbral Aura, Umbral Body', () => {
    expect(UTILITY_NODES).toHaveLength(7);
    for (const id of UTILITY_NODES)
      expect(
        nodeReach(MASTERY_ROUTES[0]!.build, id) + nodeReach(MASTERY_ROUTES[1]!.build, id),
        id,
      ).toBeLessThan(0.05);
  });
  it('taking both clumps does not pay: a Twilight Spirit on the dual route is no better than on the Light route alone before level 18', () => {
    const both = builds.find((b) => b.id === 'twilight')!;
    const lightOnly = builds.find((b) => b.id === 'twilight-light')!;
    for (const l of [11, 15]) {
      expect(evaluateSpirit(sc(l), both).damage.sustained, `L${l}`).toBeLessThanOrEqual(
        evaluateSpirit(sc(l), lightOnly).damage.sustained + 0.5,
      );
    }
    expect(takenAt(SPIRIT_BOTH_BUILD, 18)).toContain('element-dark-crescent-3');
    expect(takenAt(SPIRIT_BOTH_BUILD, 15)).not.toContain('element-dark-crescent-3');
  });
});

// Moved from core/character/spiritCalling.test.ts: core must not import the sim, so the cross-check lives here.
describe("the app's Spirit Calling is the one the sim balances", () => {
  const D = loadGameData();
  it('has the same 24 Dip mixes', () => {
    expect(D.spirit.dip.map((m) => [m.id, m.side, m.element]).sort()).toEqual(
      MIX_LIST.map((m) => [m.id, m.side, m.element]).sort(),
    );
  });
  it("matches the sim's Rank for the same picks and Turning", () => {
    for (const picks of [
      ['light', 'light', 'light'],
      ['dark', 'dark', 'dark'],
      ['light', 'dark', 'light'],
      ['dark', 'light', 'dark'],
    ] as const) {
      for (const turning of ['dawn', 'dusk', 'twilight'] as const) {
        const b: SpiritBuild = { id: 't', label: 't', picks: [...picks], turning };
        for (const level of [3, 7, 10, 14, 18]) {
          const c = newCharacter({
            calling: 'spirit',
            el1: 'light',
            el2: 'dark',
            mainElement: 'light',
            level,
            spiritPicks: [...picks],
            spiritTurning: turning,
          });
          expect(spiritRank(c, D, 'light'), `${picks} ${turning} L${level} light`).toBe(
            rankOf(b, 'light', level),
          );
          expect(spiritRank(c, D, 'dark'), `${picks} ${turning} L${level} dark`).toBe(
            rankOf(b, 'dark', level),
          );
        }
      }
    }
  });
});
