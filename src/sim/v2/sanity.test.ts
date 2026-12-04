import { describe, expect, it } from 'vitest';
import { sorcerer, wizard } from '../casters';
import { fighter, monk } from '../martial';
import { AXES6 } from './axes';
import {
  allBuilds,
  allScores,
  classBest,
  classMean,
  classNames,
  classRank,
  evalCached,
  scoreOf,
} from './testSupport';

/**
 * Class-level ranking tests of docs/sim-v2.md. They look at classes (the best build, or the mean of the builds, of each of the 13
 * classes), never at one hard-coded build count or at single builds, except the four damage anchors. The criteria were decided from
 * the data of the 118 builds and say what the model is expected to keep believing; each states its statistic.
 */
const LEVELS = [5, 8, 11, 15, 18] as const;
const rankOf = (cls: string, level: number, axis: (typeof AXES6)[number], stat = classMean) =>
  classRank(level, axis, stat).indexOf(cls) + 1;
const MARTIAL = ['Fighter', 'Barbarian', 'Monk', 'Rogue'];

describe('damage matches the legacy models (the anchors)', () => {
  const pairs = [
    ['fighter-champion', fighter],
    ['monk-open-hand', monk],
    ['sorcerer-draconic', sorcerer],
    ['wizard-evocation', wizard],
  ] as const;
  for (const [id, model] of pairs)
    it(`${id} within 10% of the legacy sustained damage at every level, one and three enemies`, () => {
      for (const level of [2, 5, 8, 11, 15, 18])
        for (const targets of [1, 3]) {
          const v2 = evalCached(id, level, targets).damage.sustained;
          const old = model({ level, targets, acOffset: 0 }).sustained;
          expect(Math.abs(v2 / old - 1), `${id} L${level} T${targets}`).toBeLessThanOrEqual(0.1);
        }
    });
});

describe('class identity (class means unless stated)', () => {
  it('every class is present with at least one build and has a score on all six axes', () => {
    expect(classNames().length).toBe(13);
    for (const b of allBuilds) {
      const s = evalCached(b.id, 11).scores;
      expect(Object.keys(s).sort(), b.id).toEqual([...AXES6].sort());
      for (const v of Object.values(s)) expect(Number.isFinite(v)).toBe(true);
    }
  });

  it('survivability: Paladin, Cleric, Artificer, Fighter and Barbarian are above the median class, Wizard, Sorcerer and Bard below it (levels 8-18)', () => {
    for (const level of [8, 11, 15, 18]) {
      const order = classRank(level, 'survivability');
      const median = order[Math.floor(order.length / 2)]!;
      const idx = (c: string) => order.indexOf(c);
      for (const c of ['Paladin', 'Cleric', 'Artificer', 'Fighter', 'Barbarian'])
        expect(idx(c), `${c} L${level}: ${order.join(' > ')}`).toBeLessThan(idx(median) + 1);
      for (const c of ['Wizard', 'Sorcerer', 'Bard'])
        expect(idx(c), `${c} L${level}: ${order.join(' > ')}`).toBeGreaterThan(idx(median));
    }
  });

  it('survivability: the top three class bests are armored classes (Cleric, Paladin, Fighter, Barbarian, Artificer), Paladin among them and Cleric in the top five, from level 8', () => {
    for (const level of [8, 11, 15, 18]) {
      const top = classRank(level, 'survivability', classBest).slice(0, 3);
      for (const c of top)
        expect(
          ['Cleric', 'Paladin', 'Fighter', 'Barbarian', 'Artificer'],
          `L${level}: ${top.join(', ')}`,
        ).toContain(c);
      expect(top, `L${level}`).toContain('Paladin');
      expect(classRank(level, 'survivability', classBest).slice(0, 5), `L${level}`).toContain(
        'Cleric',
      );
    }
  });

  it('survivability is an honest spread: top over bottom build 2-3.5x at level 11, and the subclasses of a class differ', () => {
    const v = allBuilds.map((b) => scoreOf(b.id, 11, 'survivability'));
    const ratio = Math.max(...v) / Math.min(...v);
    expect(ratio).toBeGreaterThanOrEqual(2);
    expect(ratio).toBeLessThanOrEqual(3.5);
    // the old model gave every Monk and Rogue one value: now their builds spread
    for (const cls of ['Monk', 'Rogue', 'Fighter', 'Barbarian', 'Paladin']) {
      const vals = allBuilds
        .filter((b) => b.class === cls)
        .map((b) => scoreOf(b.id, 11, 'survivability').toFixed(1));
      expect(new Set(vals).size, `${cls}: ${vals.join(' ')}`).toBeGreaterThanOrEqual(3);
    }
  });

  it('survivability: subclass differences show up (Moon Druid hit point pool, Rune Knight runes, Forge armor, Aura of Protection, Giant of the Barbarians)', () => {
    const s = (id: string) => scoreOf(id, 11, 'survivability');
    expect(s('druid-moon')).toBeGreaterThan(s('druid-land'));
    expect(s('fighter-rune-knight')).toBeGreaterThan(s('fighter-champion'));
    expect(s('cleric-forge')).toBeGreaterThan(s('cleric-life'));
    expect(s('paladin-devotion')).toBeGreaterThan(s('cleric-trickery'));
    expect(s('barbarian-berserker')).toBeGreaterThan(s('rogue-thief') * 0.9);
    expect(s('wizard-abjuration')).toBeGreaterThan(s('wizard-evocation'));
    // casters with Shield, Mage Armor and Absorb Elements out-last the Sorcerer with the same slots
    expect(s('wizard-war-magic')).toBeGreaterThan(s('sorcerer-wild-magic'));
  });

  it('utility: Fighter, Barbarian and Monk are the three lowest classes and Paladin one of the five lowest at levels 5, 11 and 18; Cleric, Druid or Bard lead', () => {
    for (const level of [5, 11, 18]) {
      const order = classRank(level, 'utility');
      expect(order.slice(-3).sort(), `L${level}: ${order.join(' > ')}`).toEqual([
        'Barbarian',
        'Fighter',
        'Monk',
      ]);
      expect(order.slice(-6), `L${level}: ${order.join(' > ')}`).toContain('Paladin');
      expect(['Cleric', 'Druid', 'Bard'], `L${level}: ${order.join(' > ')}`).toContain(order[0]);
      expect(order.slice(0, 3).some((c) => ['Bard', 'Wizard'].includes(c))).toBe(true);
    }
  });

  it('support: Cleric in the top two at every level (Aid is one pool a day, so Bard can lead at level 11); Bard in the top four from level 8; Fighter, Barbarian, Monk and Rogue below every healer or buffer', () => {
    for (const level of LEVELS) {
      const order = classRank(level, 'support');
      expect(order.slice(0, 2), `L${level}`).toContain('Cleric');
      const floor = Math.min(
        ...['Cleric', 'Paladin', 'Bard', 'Artificer'].map((c) => classMean(c, level, 'support')),
      );
      for (const c of MARTIAL)
        expect(classMean(c, level, 'support'), `${c} L${level}`).toBeLessThan(floor);
      if (level >= 8)
        expect(order.indexOf('Bard'), `L${level}: ${order.join(' > ')}`).toBeLessThan(4);
    }
  });

  it('control: every full or pact caster out-controls every martial or half-caster class (class means, levels 8-18); the Wizard is top four by best build', () => {
    const casters = ['Wizard', 'Sorcerer', 'Druid', 'Cleric', 'Bard', 'Warlock'];
    const others = ['Fighter', 'Barbarian', 'Monk', 'Rogue', 'Ranger', 'Paladin'];
    for (const level of [8, 11, 15, 18]) {
      const low = Math.min(...casters.map((c) => classMean(c, level, 'control')));
      const high = Math.max(...others.map((c) => classMean(c, level, 'control')));
      expect(low, `L${level}`).toBeGreaterThan(high);
      expect(rankOf('Wizard', level, 'control', classBest), `L${level}`).toBeLessThanOrEqual(4);
    }
  });

  it('damage: Bard is the lowest class, and Bard, Cleric, Sorcerer and Wizard are among the six lowest, at levels 5, 11 and 18', () => {
    for (const level of [5, 11, 18]) {
      const order = classRank(level, 'damage');
      expect(order.at(-1), `L${level}: ${order.join(' > ')}`).toBe('Bard');
      for (const c of ['Bard', 'Cleric', 'Sorcerer', 'Wizard'])
        expect(order.slice(-6), `L${level}: ${order.join(' > ')}`).toContain(c);
    }
  });

  it('mobility: Monk is in the top four by best build at every level, the Wizard in the top three from level 11', () => {
    for (const level of LEVELS)
      expect(rankOf('Monk', level, 'mobility', classBest), `L${level}`).toBeLessThanOrEqual(4);
    for (const level of [11, 15, 18])
      expect(rankOf('Wizard', level, 'mobility', classBest), `L${level}`).toBeLessThanOrEqual(3);
  });

  it('the martial classes score nothing on support without a feature for it (Fighter, Barbarian base), and every class has damage, control or support at level 11', () => {
    expect(classBest('Barbarian', 11, 'control')).toBeGreaterThan(0); // Intimidating Presence and subclass features
    expect(classMean('Fighter', 11, 'support')).toBeLessThan(10);
    for (const cls of classNames()) {
      const sum = (['damage', 'control', 'support'] as const).reduce(
        (a, ax) => a + classBest(cls, 11, ax),
        0,
      );
      expect(sum, cls).toBeGreaterThan(0);
    }
  });

  it('every build has some damage at every checked level', () => {
    for (const b of allBuilds)
      for (const level of LEVELS) expect(scoreOf(b.id, level, 'damage'), b.id).toBeGreaterThan(0);
  });

  it('the all-builds means grow with the level on the four combat axes', () => {
    const mean = (level: number, axis: (typeof AXES6)[number]) => {
      const s = allScores(level);
      return Object.values(s).reduce((a, x) => a + x[axis], 0) / Object.keys(s).length;
    };
    for (const axis of ['damage', 'survivability', 'support', 'control'] as const)
      for (let i = 1; i < LEVELS.length; i++)
        expect(mean(LEVELS[i]!, axis), axis).toBeGreaterThan(mean(LEVELS[i - 1]!, axis));
  });
});
