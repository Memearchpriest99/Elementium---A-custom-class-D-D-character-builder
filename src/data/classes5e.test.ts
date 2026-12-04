import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { Class5eSchema, Option5eSchema, Spell5eSchema } from './schemas';

// Read from disk on purpose: these two files are for the sim and scripts only, never part of the app bundle.
const read = (n: string): unknown =>
  JSON.parse(fs.readFileSync(path.join(import.meta.dirname, '5e', n), 'utf8'));
const classes = z.array(Class5eSchema).parse(read('classes.json'));
const spells = z.array(Spell5eSchema).parse(read('spells.json'));
const options = z.array(Option5eSchema).parse(read('options.json'));

const CLASSES = [
  'Artificer',
  'Barbarian',
  'Bard',
  'Cleric',
  'Druid',
  'Fighter',
  'Monk',
  'Paladin',
  'Ranger',
  'Rogue',
  'Sorcerer',
  'Warlock',
  'Wizard',
];

describe('5e class snapshot', () => {
  it('has all 13 classes', () => {
    expect(classes.map((c) => c.name).sort()).toEqual(CLASSES);
  });
  it.each(CLASSES)('%s has 20 table levels, features and subclasses', (name) => {
    const c = classes.find((x) => x.name === name)!;
    expect(c.table.map((r) => r.level)).toEqual(Array.from({ length: 20 }, (_, i) => i + 1));
    expect(c.table[0]!.profBonus).toBe(2);
    expect(c.table[19]!.profBonus).toBe(6);
    expect(c.features.length).toBeGreaterThan(5);
    expect(c.subclasses.length).toBeGreaterThanOrEqual(1);
    for (const s of c.subclasses) expect(s.features.length, `${name}: ${s.name}`).toBeGreaterThan(0);
  });
  it('has plausible class details', () => {
    const get = (n: string) => classes.find((c) => c.name === n)!;
    expect(get('Barbarian').hitDie).toBe(12);
    expect(get('Barbarian').table[4]!.columns['Rages']).toBe('3');
    expect(get('Rogue').table[0]!.columns['Sneak Attack']).toBe('1d6');
    expect(get('Wizard').casterProgression).toBe('full');
    expect(get('Wizard').table[19]!.slots).toEqual([4, 3, 3, 3, 3, 2, 2, 1, 1]);
    expect(get('Warlock').casterProgression).toBe('pact');
    expect(get('Paladin').casterProgression).toBe('half');
    const ek = get('Fighter').subclasses.find((s) => s.name === 'Eldritch Knight')!;
    expect(ek.casterProgression).toBe('third');
    expect(ek.spellList).toBe('Wizard');
    expect(get('Fighter').subclasses.some((s) => s.name === 'Battle Master')).toBe(true);
    expect(classes.reduce((n, c) => n + c.subclasses.length, 0)).toBeGreaterThanOrEqual(100);
  });
});

describe('5e spell snapshot', () => {
  const spell = (n: string) => spells.find((s) => s.name === n && s.source === 'PHB')!;
  it('Fireball matches the book', () => {
    const f = spell('Fireball');
    expect(f.level).toBe(3);
    expect(f.school).toBe('Evocation');
    expect(f.savingThrow).toEqual(['dexterity']);
    expect(f.text).toContain('20-foot-radius sphere');
    expect(f.damageDice?.dice).toEqual(['8d6']);
    expect(f.damageDice?.average).toBe(28);
    expect(f.damageDice?.perSlotLevelAverage).toBe(3.5);
    expect(f.classes).toEqual(['Sorcerer', 'Wizard']);
    expect(f.subclassLists).toContain('Fighter: Eldritch Knight');
  });
  it('cantrips scale and concentration is parsed', () => {
    expect(spell('Fire Bolt').damageDice?.cantripAverage?.['17']).toBe(22);
    expect(spell('Hold Person').concentration).toBe(true);
    expect(spell('Detect Magic').ritual).toBe(true);
  });
  it('has plausible counts per level', () => {
    const n = (l: number) => spells.filter((s) => s.level === l).length;
    expect(n(0)).toBeGreaterThan(30);
    for (let l = 1; l <= 9; l++) expect(n(l)).toBeGreaterThan(15);
    expect(spells.length).toBeGreaterThan(450);
    expect(spells.filter((s) => s.classes.includes('Wizard')).length).toBeGreaterThan(250);
  });
});

describe('5e optional features snapshot', () => {
  const opt = (n: string) => options.find((o) => o.name === n)!;
  it('holds invocations, maneuvers, metamagic, infusions, disciplines, fighting styles and pact boons', () => {
    const count = (t: RegExp) => options.filter((o) => o.featureType.some((x) => t.test(x))).length;
    expect(count(/^EI$/)).toBeGreaterThan(40);
    expect(count(/^MV:B$/)).toBe(23);
    expect(count(/^MM$/)).toBe(10);
    expect(count(/^AI$/)).toBeGreaterThan(10);
    expect(count(/^ED$/)).toBeGreaterThan(10);
    expect(count(/^FS:/)).toBeGreaterThan(5);
    expect(count(/^PB$/)).toBeGreaterThanOrEqual(3);
  });
  it('keeps the rules text with the tags stripped and no excluded source', () => {
    expect(opt('Agonizing Blast').text).toContain('add your Charisma modifier');
    expect(opt('Agonizing Blast').prerequisite).toContain('eldritch blast');
    expect(opt('Riposte').consumes).toBe('Superiority Die');
    for (const o of options) {
      expect(o.text, o.name).not.toMatch(/\{@|undefined|\[object/);
      expect(o.source.startsWith('UA'), o.name).toBe(false);
    }
  });
});
