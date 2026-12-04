import { describe, expect, it } from 'vitest';
import { AXES6, type Scores } from './axes';
import { bodyOf, makeContext } from './context';
import { spell5e, spells5e } from './data';
import { SPELL_OVERRIDES, scoreSpell, spellSix } from './spells';
import type { Build } from './spec';
import { BuildSchema } from './spec';

/** A wizard-like context at a level, for one or three enemies. */
const ctxAt = (level: number, targets: number) => {
  const b: Build = BuildSchema.parse({
    id: 'probe',
    class: 'Wizard',
    subclass: 'probe',
    source: 'PHB',
    chassis: { hitDie: 6, mainAbility: 'int', ac: 12, saves: ['int', 'wis'] },
    resources: { casting: { class: 'Wizard', progression: 'full', ability: 'int' } },
  });
  const { body } = bodyOf(b, level, { cantrips: 4, maxSlot: 5 });
  return makeContext({ scenario: { level, targets, acOffset: 0 }, body });
};
const six = (name: string, slot: number, level = 5, targets = 1, riders = []): Scores => {
  const { vars } = ctxAt(level, targets);
  return spellSix(spell5e(name), slot, { vars, riders });
};
const close = (a: number, b: number, tol = 0.02) =>
  expect(Math.abs(a - b), `${a} vs ${b}`).toBeLessThanOrEqual(Math.max(0.05, Math.abs(b) * tol));

/**
 * Hand-checked values at level 5 (proficiency 3, casting modifier +4, DC 15; benchmark enemy AC 15, save +5, so a save is
 * failed 9/20 = 0.45 of the time; enemy damage per round 35.5, Fighter ally 18.9). Per-cast totals over the fight.
 */
describe('known spells', () => {
  const { vars: v } = ctxAt(5, 1);
  const pf = 0.45;
  const cover3 = pf + pf ** 2 + pf ** 3;
  const adv = v['advGain']! + 0.15;

  it('Fireball at 3rd level: 8d6 = 28, half on a save, once per creature in the area', () => {
    close(six('Fireball', 3).damage, 28 * (pf + 0.5 * (1 - pf)));
    close(six('Fireball', 3, 5, 3).damage, 3 * 28 * (pf + 0.5 * (1 - pf)));
    close(six('Fireball', 4).damage, 31.5 * (pf + 0.5 * (1 - pf)));
    expect(six('Fireball', 3).control).toBe(0);
  });
  it('Hold Person: the enemy loses its round while paralyzed (repeat save), allies gain advantage', () => {
    // the ally gain against a helpless target is capped at a quarter of an enemy round
    close(
      six('Hold Person', 2).control,
      cover3 * (35.5 + Math.min(3 * v['allyDpr']! * adv, 0.25 * 35.5)),
    );
    // one more target per slot level above 2nd, but a single benchmark enemy
    close(six('Hold Person', 3).control, six('Hold Person', 2).control);
    expect(six('Hold Person', 2).damage).toBe(0);
  });
  it('Haste: an extra weapon attack and +2 AC for an ally for three rounds, +30 ft of speed', () => {
    const s = six('Haste', 3);
    close(s.support, 3 * (v['allyPerAttack']! + 2 * v['acValue']!));
    expect(s.mobility).toBe(3);
  });
  it('Bless: d4 on the attacks of three allies', () => {
    close(six('Bless', 1).support, 3 * 3 * v['allyDpr']! * (2.5 / 20 / v['allyHit']!));
  });
  it('Cure Wounds: 1d8 + modifier, x0.8, on an ally and on itself', () => {
    const s = six('Cure Wounds', 1);
    close(s.support, (4.5 + 4) * 0.8);
    close(s.survivability, (4.5 + 4) * 0.8);
    close(six('Cure Wounds', 3).support, (4.5 * 3 + 4) * 0.8);
  });
  it('Healing Word: 1d4 + modifier', () => {
    close(six('Healing Word', 1).support, (2.5 + 4) * 0.8);
  });
  it('Misty Step: 30 ft of teleport = 3 mobility points', () => {
    const s = six('Misty Step', 2);
    expect(s.mobility).toBe(3);
    expect(s.damage + s.control + s.support).toBe(0);
  });
  it('Fly: a 60 ft fly speed = 6 points', () => {
    expect(six('Fly', 3).mobility).toBe(6);
  });
  it('Entangle: restrained (half the enemy round, advantage for allies) until a Strength check frees it (a repeat try each round), plus difficult terrain', () => {
    close(
      six('Entangle', 1).control,
      cover3 * (0.5 * 35.5 + Math.min(0.7 * 3 * v['allyDpr']! * adv, 0.25 * 35.5)) + 0.1 * 35.5 * 3,
      0.03,
    );
    // the same escape rule for every spell whose restraint is broken with an action
    for (const n of ['Web', "Evard's Black Tentacles"] as const) {
      const s = spell5e(n);
      expect(/use its action to make a/i.test(s.text), n).toBe(true);
    }
    expect(six('Web', 2).control).toBeLessThan(
      pf * 3 * (0.5 * 35.5 + Math.min(0.7 * 3 * v['allyDpr']! * adv, 0.25 * 35.5)) + 0.1 * 35.5 * 3,
    );
  });
  it('Banishment: the enemy is out of the fight until it saves (no repeat, three rounds)', () => {
    close(six('Banishment', 4).control, pf * 3 * (35.5 + 0.3 * 3 * v['allyDpr']! * adv));
  });
  it('Spirit Guardians: one 3d8 a round (the data lists radiant and necrotic), half on a save, plus slowing', () => {
    const s = six('Spirit Guardians', 3);
    close(s.damage, 3 * 13.5 * (pf + 0.5 * (1 - pf)));
    close(s.control, 0.1 * 35.5 * 3);
    close(six('Spirit Guardians', 3, 5, 3).damage, 3 * s.damage);
  });
  it('Web: restrained plus terrain, with a little fire damage', () => {
    const s = six('Web', 2);
    expect(s.control).toBeGreaterThan(30);
    close(s.damage, 5 * pf * 3, 0.05); // no half damage on a save: 2d4 only to a creature in the burning web
  });
  it('Hypnotic Pattern: incapacitated until the first damage: one round of a single enemy, more of a spread of three', () => {
    close(six('Hypnotic Pattern', 3).control, pf * 1 * (35.5 + 0.3 * 3 * v['allyDpr']! * adv));
    const three = ctxAt(5, 3).vars;
    const e3 = three['enemyDpr']!;
    const rounds3 = 1 + 2 * (1 - 1 / 3);
    close(
      spellSix(spell5e('Hypnotic Pattern'), 3, { vars: three, riders: [] }).control,
      pf * rounds3 * (3 * (e3 * 1 + 0) + 0.3 * 3 * three['allyDpr']! * (three['advGain']! + 0.15)),
      0.03,
    );
  });
  it('a held creature with a repeat save (Hold Person, Hold Monster) keeps the cover rule; Banishment (no repeat) the whole fight', () => {
    close(six('Hold Monster', 5).control, six('Hold Person', 2).control);
    close(six('Banishment', 4).control, pf * 3 * (35.5 + 0.3 * 3 * v['allyDpr']! * adv));
  });
  it('a roll rider (Agonizing Blast) is added to every beam, a cast rider once per cast', () => {
    const beams = BuildSchema.parse({
      id: 'p',
      class: 'Warlock',
      subclass: 'p',
      source: 'PHB',
      chassis: { hitDie: 8, mainAbility: 'cha', ac: 12, saves: ['wis', 'cha'] },
      riders: [{ name: 'roll', add: '3', riderPer: 'roll', cantrip: true, source: 'per beam' }],
    });
    const cast = { ...beams, riders: [{ ...beams.riders[0]!, riderPer: 'cast' as const }] };
    const eb = spell5e('Eldritch Blast');
    const { vars } = ctxAt(11, 1); // three beams at level 11
    const base = spellSix(eb, 0, { vars, riders: [] }).damage;
    const perRoll = spellSix(eb, 0, { vars, riders: beams.riders }).damage;
    const perCast = spellSix(eb, 0, { vars, riders: cast.riders }).damage;
    expect(perRoll - base).toBeGreaterThan(perCast - base);
    close(perCast - base, 3 * Math.min(1, 3 * v['spHit']!), 0.5);
  });
  it('Counterspell: a quarter of an enemy round', () => {
    close(six('Counterspell', 3).control, 0.25 * 35.5);
    expect(scoreSpell(spell5e('Counterspell'), 3, { vars: v, riders: [] }).lane).toBe('reaction');
  });
  it('Shield: +5 AC for the round, a proportional cut (5 AC steps of the enemy hit chance)', () => {
    const r = scoreSpell(spell5e('Shield'), 1, { vars: v, riders: [] });
    close(r.cut, 5 * v['acCut']!);
    expect(r.per.survivability).toBe(0);
    close(six('Shield', 1).survivability, 5 * v['acCut']! * v['incoming']!);
    expect(six('Shield', 1).support).toBe(0);
  });
  it('Mage Armor: +3 AC, always on (one round of it counts per round)', () => {
    const r = scoreSpell(spell5e('Mage Armor'), 1, { vars: v, riders: [] });
    expect(r.daily).toBe(true);
    close(r.cut, 3 * v['acCut']!);
  });
  it('Knock and Detect Magic, Find Familiar, Tiny Hut: utility only', () => {
    for (const [n, pts] of [
      ['Knock', 1],
      ['Detect Magic', 2.5],
      ['Find Familiar', 2.5],
      ["Leomund's Tiny Hut", 1.5],
    ] as const) {
      const s = six(n, Math.max(1, spell5e(n).level));
      expect(s.utility, n).toBe(pts);
      expect(s.damage + s.control + s.support + s.survivability, n).toBe(0);
    }
  });
  it('Polymorph: a failed save removes 90% of the enemy for the fight', () => {
    close(six('Polymorph', 4).control, 0.9 * pf * 35.5 * 3);
  });
  it('Wall of Force: a third of the enemies damage blocked for the fight', () => {
    close(six('Wall of Force', 5).control, 0.35 * 35.5 * 3);
  });
  it('Cloudkill: 5d8 every round for three rounds', () => {
    close(six('Cloudkill', 5).damage, 22.5 * (pf + 0.5 * (1 - pf)) * 3);
  });
  it('Spiritual Weapon: a bonus-action attack every round, 1d8 + modifier', () => {
    const r = scoreSpell(spell5e('Spiritual Weapon'), 2, { vars: v, riders: [] });
    expect(r.lane).toBe('bonus');
    expect(r.laneRounds).toBe(3);
    close(r.per.damage, v['spHit']! * (4.5 + 4) + v['spCrit']! * 4.5);
  });
  it('Darkness: obscured enemies (control) and a utility use', () => {
    const s = six('Darkness', 2);
    close(s.control, 0.12 * 35.5 * 3);
    expect(s.utility).toBe(1.5);
  });
  it('Magic Missile: 3 darts at 1st level, each 1d4 + 1, auto-hit', () => {
    close(six('Magic Missile', 1).damage, 3 * 3.5);
    close(six('Magic Missile', 3).damage, 5 * 3.5);
  });
});

describe('every spell', () => {
  const { vars } = ctxAt(11, 3);
  const all = [...spells5e().values()];

  it('scores finite, non-negative numbers on all six axes at every slot level it can be cast with', () => {
    for (const s of all)
      for (let slot = Math.max(1, s.level); slot <= 9; slot++)
        for (const a of AXES6) {
          const v = spellSix(s, slot, { vars, riders: [] })[a];
          expect(Number.isFinite(v) && v >= 0, `${s.name} slot ${slot} ${a}: ${v}`).toBe(true);
        }
  });

  it('is deterministic', () => {
    for (const n of ['Fireball', 'Haste', 'Hold Person'])
      expect(spellSix(spell5e(n), 5, { vars, riders: [] })).toEqual(
        spellSix(spell5e(n), 5, { vars, riders: [] }),
      );
  });

  it('every override names a real spell and only valid expressions', () => {
    for (const [name, ov] of Object.entries(SPELL_OVERRIDES)) {
      const s = spell5e(name);
      expect(() => scoreSpell(s, Math.max(1, s.level), { vars, riders: [] }), name).not.toThrow();
      expect(ov.note, `${name} needs a note`).toBeTruthy();
    }
  });

  it('prints the top ten per axis and the spells with no value at all (for a human spot-check)', () => {
    const rows = all.map((s) => ({
      name: s.name,
      level: s.level,
      six: spellSix(s, Math.max(1, s.level), { vars, riders: [] }),
    }));
    const lines: string[] = [];
    for (const a of AXES6) {
      const top = [...rows].sort((x, y) => y.six[a] - x.six[a]).slice(0, 10);
      lines.push(
        `top 10 ${a} (level 11, three enemies, own slot level): ` +
          top.map((r) => `${r.name} ${r.six[a].toFixed(0)}`).join(', '),
      );
    }
    const zero = rows.filter((r) => AXES6.every((a) => r.six[a] === 0)).map((r) => r.name);
    lines.push(`zero everywhere (${zero.length}): ${zero.join(', ')}`);
    console.log(lines.join('\n'));
    // with the minimum utility point, no spell scores nothing at all
    expect(zero).toEqual([]);
  });
});

describe('single-target locks are bounded', () => {
  it('Hold Person, Hold Monster and Banishment are worth at most pFail x enemy damage x 1.25 per round of a fight', () => {
    for (const level of [5, 11, 18]) {
      const { vars } = ctxAt(level, 1);
      for (const n of ['Hold Person', 'Hold Monster', 'Banishment']) {
        const spell = spell5e(n);
        const total = six(n, Math.max(spell.level, 2), level).control;
        const cap = 1.25 * vars['pFail']! * vars['enemyDpr']! * 3;
        expect(total, `${n} L${level}`).toBeLessThanOrEqual(cap + 1e-6);
      }
    }
  });
});
