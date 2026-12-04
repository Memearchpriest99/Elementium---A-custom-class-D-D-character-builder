import { describe, expect, it } from 'vitest';
import { buildTree, nodeNumbers } from '../core/buildTree';
import { ELEMENTS } from '../core/config';
import { newCharacter } from '../core/character/character';
import { computeDerived } from '../core/character/derived';
import { variantsFor } from '../core/character/features';
import { loadGameData } from './index';

const D = loadGameData();
const T = buildTree();
const entry = (id: string) => D.abilities[id]!;
const region = (id: string) => entry(id).tags[0]!;
const upgradesIn = (pred: (id: string) => boolean, feature: string) =>
  T.nodes.filter((n) => pred(n.id) && entry(n.id).upgrades?.includes(feature as never)).length;

describe('skill tree node data', () => {
  it('has text for every node and nothing else', () => {
    expect(Object.keys(D.abilities).sort()).toEqual(T.nodes.map((n) => n.id).sort());
    for (const [id, a] of Object.entries(D.abilities)) {
      expect(a.name.length, id).toBeGreaterThan(2);
      expect(a.text.length, id).toBeGreaterThan(10);
    }
  });

  it('region sizes match the tree (29 inner + start, 60 outer, 32 boundary, 72 mastery)', () => {
    const count = (r: string) => Object.keys(D.abilities).filter((id) => id !== 'start' && region(id) === r).length;
    expect([count('inner'), count('outer'), count('boundary'), count('mastery')]).toEqual([29, 60, 32, 72]);
  });

  it('diamonds are new abilities with all 8 element variants and never upgrade a feature', () => {
    const diamonds = T.nodes.filter((n) => n.kind === 'advanced');
    expect(diamonds).toHaveLength(16);
    for (const n of diamonds) {
      const a = entry(n.id);
      expect(a.kind, n.id).toBe('ability');
      expect(a.upgrades, n.id).toBeUndefined();
      expect(Object.keys(a.elementModifiers ?? {}).sort(), n.id).toEqual([...ELEMENTS].sort());
      expect(a.cost, n.id).toBeGreaterThanOrEqual(1);
      expect(a.action, n.id).toBeTruthy();
      if (n.role === 'entrance') expect(a.cost, n.id).toBeLessThanOrEqual(2);
      else expect(a.cost! >= 2 && a.cost! <= 3, n.id).toBe(true);
    }
  });

  it('ordinary nodes are upgrades that name what they upgrade', () => {
    for (const n of T.nodes.filter((x) => x.kind !== 'advanced')) {
      const a = entry(n.id);
      expect(a.kind, n.id).toBe('upgrade');
      expect(a.upgrades?.length, n.id).toBeGreaterThan(0);
      expect(a.elementModifiers, n.id).toBeUndefined();
    }
  });

  it('every class feature is upgraded in every region where it can be', () => {
    for (const feature of ['bend', 'bolt', 'blast', 'ward', 'body']) {
      const regions = feature === 'body' ? ['outer', 'boundary', 'mastery'] : ['inner', 'outer', 'boundary', 'mastery'];
      for (const r of regions) expect(upgradesIn((id) => id !== 'start' && region(id) === r, feature), `${feature} in ${r}`).toBeGreaterThan(0);
    }
  });

  it('every element wedge and mastery clump upgrades every feature', () => {
    for (const el of ELEMENTS) {
      const wedge = (id: string) => id.startsWith(`element-ring-${el}-`);
      for (const f of ['bolt', 'ward', 'blast', 'bend', 'body']) expect(upgradesIn(wedge, f), `${el} boundary ${f}`).toBeGreaterThan(0);
      const clump = (id: string) => D.abilities[id]?.tier === 'mastery' && id.startsWith(`element-${el}-`);
      expect(upgradesIn(clump, 'bolt'), `${el} mastery bolt`).toBe(3);
      expect(upgradesIn(clump, 'blast'), `${el} mastery blast`).toBe(2);
      expect(upgradesIn(clump, 'ward'), `${el} mastery ward`).toBe(1);
      expect(upgradesIn(clump, 'bend'), `${el} mastery bend`).toBe(1);
      expect(upgradesIn(clump, 'body'), `${el} mastery body`).toBe(2);
    }
  });

  it('never grants spells or spellcasting', () => {
    for (const [id, a] of Object.entries(D.abilities)) {
      const all = [a.name, a.text, ...Object.values(a.elementModifiers ?? {})].join(' ');
      expect(all, id).not.toMatch(/\bspell|\bcast(s|ing)?\b/i);
    }
  });

  it('shows Master one variant, Weaver two, Spirit Light and Dark', () => {
    const node = entry('inner-r3-10'); // #24, Rally (Wood / Support)
    expect(nodeNumbers(T).get('inner-r3-10')).toBe(24);
    expect(node.name).toBe('Rally');
    expect(variantsFor(newCharacter({ calling: 'master', el1: 'earth' }), node).map((v) => v.element)).toEqual(['earth']);
    expect(variantsFor(newCharacter({ calling: 'weaver', el1: 'fire', el2: 'earth' }), node).map((v) => v.element)).toEqual(['fire', 'earth']);
    expect(variantsFor(newCharacter({ calling: 'spirit', el1: 'light', el2: 'dark' }), node).map((v) => v.element)).toEqual(['light', 'dark']);
  });

  it('applies numeric node effects to the sheet', () => {
    const base = newCharacter({ level: 5, calling: 'master', el1: 'fire', mainElement: 'fire', baseScores: { str: 8, dex: 14, con: 14, int: 8, wis: 10, cha: 15 } });
    const none = computeDerived(base, D);
    const guard = computeDerived({ ...base, taken: ['start', 'inner-r1-01'] }, D);
    expect(guard.ac).toBe(10 + none.mods.dex + Math.min(none.mods.cha, 3));
    expect(computeDerived({ ...base, taken: ['start', 'inner-r1-00'] }, D).chi.max).toBe(none.chi.max + 1);
    expect(computeDerived({ ...base, taken: ['start', 'inner-r1-03'] }, D).hp).toBe(none.hp + base.level);
    expect(computeDerived({ ...base, taken: ['start', 'inner-r2-03'] }, D).boltAttack).toBe(none.boltAttack + 1);
    expect(computeDerived({ ...base, taken: ['start', 'inner-r3-13'] }, D).speed).toBe(none.speed + 5);
  });

  // ---------------------------------------------------------------- no double effects
  /** Words that identify each element's bolt additional effect (class data), which no node may repeat for that element. */
  const SIGNATURE: Record<string, RegExp> = {
    fire: /flammable|unattended|dim light/i,
    water: /speed[^.]*(reduc|halv|is 0)|(reduc|halv)[^.]*speed|slowed/i,
    air: /\bpush/i,
    earth: /difficult terrain/i,
    metal: /\bpull/i,
    wood: /temporary hit points/i,
    light: /outline|invisib/i,
    dark: /cannot regain|can't regain|stop[^.]*regain/i,
  };
  const OWN_TYPES: Record<string, RegExp> = {
    fire: /\bfire\b/i, water: /\bcold\b|bludgeoning/i, air: /lightning|thunder|bludgeoning/i, earth: /bludgeoning|piercing|slashing/i,
    metal: /bludgeoning|piercing|slashing/i, wood: /poison|bludgeoning/i, light: /radiant/i, dark: /necrotic/i,
  };
  const ownedBy = (id: string, el: string) => id.startsWith(`element-ring-${el}-`) || id.startsWith(`element-${el}-`);
  const resists = (t: string, types: RegExp) =>
    (t.match(/[^.]*\b(resistance|resistant|immune|immunity)\b[^.]*/gi) ?? []).some((sentence) => types.test(sentence));

  it('boundary and mastery nodes never grant resistance or immunity to their own damage types', () => {
    for (const el of ELEMENTS) {
      for (const [id, a] of Object.entries(D.abilities)) {
        if (ownedBy(id, el)) expect(resists(`${a.name}. ${a.text}`, OWN_TYPES[el]!), `${id} ${a.name}`).toBe(false);
      }
    }
  });

  it('nothing repeats the bolt additional effect of its own element', () => {
    for (const el of ELEMENTS) {
      for (const [id, a] of Object.entries(D.abilities)) {
        if (ownedBy(id, el)) expect(`${a.name}. ${a.text}`, `${id} ${a.name}`).not.toMatch(SIGNATURE[el]!);
        const variant = a.elementModifiers?.[el];
        if (variant) expect(variant, `${id} ${a.name} (${el})`).not.toMatch(SIGNATURE[el]!);
      }
    }
  });

  it('each flat stat bonus has a single source', () => {
    const sources = (stat: string) => Object.entries(D.abilities).filter(([, a]) => a.effects?.some((e) => e.stat === stat)).map(([id]) => id);
    expect(sources('chiMax')).toHaveLength(1);
    expect(sources('boltAttack')).toHaveLength(1);
    expect(sources('hpPerLevel')).toHaveLength(1);
    expect(sources('speed')).toHaveLength(1);
    expect(sources('unarmoredDefense')).toHaveLength(1);
  });

  it('no two nodes in the tree share a name or identical text', () => {
    const names = Object.values(D.abilities).map((a) => a.name);
    expect(names.filter((n, i) => names.indexOf(n) !== i)).toEqual([]);
    const texts = Object.values(D.abilities).map((a) => a.text);
    expect(texts.filter((t, i) => texts.indexOf(t) !== i)).toEqual([]);
  });

  it('elemental mastery nodes are big: every one carries a capstone-sized effect (dice, aura, once per rest, area, extra attacks)', () => {
    const BIG = /\d|once per|maximum|level|double|twice|three times|another creature|aura|each creature|every creature/i;
    for (const [id, a] of Object.entries(D.abilities)) {
      if (a.tier !== 'mastery') continue;
      expect(a.text.length >= 90 || BIG.test(a.text), `${id} ${a.name} reads small`).toBe(true);
      expect(a.text.length, id).toBeGreaterThan(40);
    }
  });
});
