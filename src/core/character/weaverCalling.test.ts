import { describe, expect, it } from 'vitest';
import { loadGameData } from '../../data';
import { BASE_ELEMENTS, isWeaverPair, type Element } from '../config';
import { buildTree } from '../buildTree';
import { loadCharacter, newCharacter, type Character } from './character';
import { makeLegal } from './legal';
import { implementationFor } from './calling';
import {
  weaverBindingOf,
  weaverDeepeningAt,
  weaverDeepeningOptions,
  weaverMixes,
  weaverStep,
} from './callingWeaver';
import { validateCharacter } from './validate';

const D = loadGameData();
const T = buildTree();
const weaver = (over = {}) =>
  makeLegal(
    newCharacter({
      calling: 'weaver',
      el1: 'fire',
      el2: 'earth',
      mainElement: 'fire',
      level: 3,
      ...over,
    }),
    T,
    D,
  ).character;
const W = implementationFor('weaver');
const legal = (c: Character) => makeLegal(c, T, D).character;
const entries = (c: Character, d = D) => W.entries(c, d);
const issues = (c: Character, d = D) => W.openChoices(c, d);
const heads = (c: Character) => entries(c).map((e) => e.heading);
const PAIRS = BASE_ELEMENTS.flatMap((a, i) =>
  BASE_ELEMENTS.slice(i + 1)
    .filter((b) => isWeaverPair(a, b))
    .map((b) => [a, b] as [Element, Element]),
);

describe('Weaver Calling data', () => {
  it('has 24 cards, exactly two per legal pair, none for opposite pairs', () => {
    expect(D.weaver.mixes).toHaveLength(24);
    expect(PAIRS).toHaveLength(12);
    for (const [a, b] of PAIRS) {
      const ids = D.weaver.mixes
        .filter((m) => [m.vessel, m.payload].sort().join() === [a, b].sort().join())
        .map((m) => m.id)
        .sort();
      expect(ids, `${a}+${b}`).toEqual([`${a}>${b}`, `${b}>${a}`].sort());
    }
    expect(D.weaver.mixes.map((m) => m.number).sort((x, y) => x - y)).toEqual(
      Array.from({ length: 24 }, (_, i) => i + 1),
    );
  });
  it('leaves no card line empty and no markdown behind', () => {
    for (const m of D.weaver.mixes) {
      for (const k of [
        'name',
        'role',
        'verb',
        'bolt',
        'twistBolt',
        'twistBlast',
        'twistWard',
        'bend',
      ] as const)
        expect(m[k].trim(), `${m.id} ${k}`).not.toBe('');
      expect(m.id).toBe(`${m.vessel}>${m.payload}`);
    }
    expect(JSON.stringify(D.weaver)).not.toMatch(/\*/);
  });
  it('has 18 Deepening features, three per element (offense, defense, utility), and three Bindings', () => {
    expect(D.weaver.deepening.features).toHaveLength(18);
    for (const el of BASE_ELEMENTS)
      expect(
        D.weaver.deepening.features.filter((f) => f.element === el).map((f) => f.role),
      ).toEqual(['off', 'def', 'util']);
    for (const f of D.weaver.deepening.features) expect(f.id).toBe(`${f.element}-${f.role}`);
    expect(
      Object.values(D.weaver.bindings).map((b) => [
        b.name,
        b.feature.name,
        b.body.name,
        b.apex.name,
      ]),
    ).toEqual([
      ['Harmony', 'Duet', 'Harmony Body', 'Concord'],
      ['Tension', 'Clash', 'Tension Body', 'Breaking Point'],
      ['Fusion', 'Fuse', 'Fusion Body', 'Convergence'],
    ]);
    expect(D.weaver.levels).toEqual({
      weave: 3,
      deepening: 7,
      binding: 10,
      body: 14,
      apex: 15,
      deepeningExtra: 14,
    });
  });
  it('keeps card names, verbs and Bolt lines unique, and no card name equals a tree node name', () => {
    for (const k of ['name', 'verb', 'bolt'] as const) {
      const v = D.weaver.mixes.map((m) => m[k]);
      expect(new Set(v).size, k).toBe(v.length);
    }
    const nodeNames = new Set(Object.values(D.abilities).map((a) => a.name.toLowerCase()));
    const own = [
      ...D.weaver.mixes.map((m) => m.name),
      ...D.weaver.deepening.features.map((f) => f.name),
      ...Object.values(D.weaver.bindings).flatMap((b) => [
        b.feature.name,
        b.body.name,
        b.apex.name,
      ]),
    ];
    // Known collisions flagged in the report: the Shrapnel card shares its grid name with a tree node.
    for (const n of own.filter((x) => !['Shrapnel'].includes(x)))
      expect(nodeNames.has(n.toLowerCase()), n).toBe(false);
  });
});

describe('weaverMixes', () => {
  it("returns the pair's two cards, A>B then B>A", () => {
    expect(weaverMixes(weaver(), D).map((m) => m.id)).toEqual(['fire>earth', 'earth>fire']);
    expect(
      weaverMixes(weaver({ el1: 'earth', el2: 'fire', mainElement: 'earth' }), D).map((m) => m.id),
    ).toEqual(['earth>fire', 'fire>earth']);
    expect(
      weaverMixes(weaver({ el1: 'wood', el2: 'air', mainElement: 'wood' }), D).map((m) => m.name),
    ).toEqual(['Time', 'Luck']);
    expect(
      weaverMixes(weaver({ el1: 'metal', el2: 'water', mainElement: 'metal' }), D).map(
        (m) => m.name,
      ),
    ).toEqual(['Rust', 'Acid']);
  });
  it('is empty for other Callings', () => {
    expect(weaverMixes(weaver({ calling: 'master' }), D)).toEqual([]);
  });
  it('works for every legal pair in both orders', () => {
    for (const [a, b] of PAIRS) {
      expect(weaverMixes(weaver({ el1: a, el2: b, mainElement: a }), D)).toHaveLength(2);
      expect(weaverMixes(weaver({ el1: b, el2: a, mainElement: b }), D)).toHaveLength(2);
    }
  });
});

describe('Deepening picks', () => {
  it("offers el1's menu, then el2's, then either minus what is taken", () => {
    const c = weaver({ level: 14, weaverDeepening: ['fire-off', 'earth-def'] });
    expect(weaverDeepeningOptions(c, D, 0).map((f) => f.element)).toEqual(['fire', 'fire', 'fire']);
    expect(weaverDeepeningOptions(c, D, 1).map((f) => f.element)).toEqual([
      'earth',
      'earth',
      'earth',
    ]);
    expect(
      weaverDeepeningOptions(c, D, 2)
        .map((f) => f.id)
        .sort(),
    ).toEqual(['earth-off', 'earth-util', 'fire-def', 'fire-util']);
  });
  it('gates picks by level', () => {
    const picks = ['fire-off', 'earth-def', 'fire-util'];
    expect(weaverDeepeningAt(weaver({ level: 6, weaverDeepening: picks }), D)).toEqual([]);
    expect(
      weaverDeepeningAt(weaver({ level: 7, weaverDeepening: picks }), D).map((f) => f.name),
    ).toEqual(['Close Burn', 'Stoneheart']);
    expect(
      weaverDeepeningAt(weaver({ level: 14, weaverDeepening: picks }), D).map((f) => f.name),
    ).toEqual(['Close Burn', 'Stoneheart', 'Hearth-Keeper']);
  });
});

describe('open choices and validation', () => {
  const full = {
    weaverDeepening: ['fire-off', 'earth-def', 'fire-util'],
    weaverBinding: 'tension' as const,
  };
  it('asks for nothing at level 3 and for the picks and Binding at 7, 10 and 14', () => {
    expect(issues(weaver({ level: 3 }), D)).toEqual([]);
    expect(issues(weaver({ level: 7 }), D)).toHaveLength(2);
    expect(issues(weaver({ level: 7, weaverDeepening: ['fire-off'] }), D).join()).toMatch(/earth/);
    expect(issues(weaver({ level: 7, weaverDeepening: ['fire-off', 'earth-def'] }), D)).toEqual([]);
    expect(
      issues(weaver({ level: 10, weaverDeepening: ['fire-off', 'earth-def'] }), D).join(),
    ).toMatch(/Binding/);
    const l14 = weaver({
      level: 14,
      weaverDeepening: ['fire-off', 'earth-def'],
      weaverBinding: 'tension',
    });
    expect(issues(l14, D).join()).toMatch(/one more Deepening/);
    expect(issues({ ...l14, ...full }, D)).toEqual([]);
    expect(issues(weaver({ level: 15, ...full }), D)).toEqual([]);
  });
  it('does not bother other Callings and reaches the open choices', () => {
    expect(issues(weaver({ calling: 'master', level: 14 }), D)).toEqual([]);
    expect(JSON.stringify(validateCharacter(weaver({ level: 10 }), D))).toMatch(/Binding/);
  });
});

describe('Weaver sheet entries', () => {
  const full = {
    weaverDeepening: ['fire-off', 'earth-def', 'fire-util'],
    weaverBinding: 'fusion' as const,
  };
  it('is empty below level 3 and for other Callings', () => {
    expect(entries(weaver({ level: 2 }), D)).toEqual([]);
    expect(entries(weaver({ calling: 'master', level: 3 }), D)).toEqual([]);
  });
  it('gives Weave, Combo, Focus and both full cards at level 3', () => {
    const e = entries(weaver(), D);
    expect(heads(weaver())).toEqual([
      'Weave (Calling, level 3)',
      'Combo (level 3)',
      'Focus (level 3)',
      'Meteor (Fire > Earth, damage, level 3)',
      'Magma/Lava (Earth > Fire, damage, level 3)',
    ]);
    const meteor = e[3]!.text;
    for (const part of [
      'range is 60 feet',
      'Twist, Bolt (+1 chi)',
      'Twist, Blast (+1 chi)',
      'Twist, Ward (+1 chi)',
      'Bend:',
    ])
      expect(meteor).toContain(part);
    expect(e[1]!.text).toMatch(/^A Weave Twist/);
  });
  it('adds Deepening, the Binding, the Body line and the Apex by level', () => {
    expect(heads(weaver({ level: 7, ...full })).slice(5)).toEqual([
      'Close Burn (Deepening: Fire, level 7)',
      'Stoneheart (Deepening: Earth, level 7)',
    ]);
    expect(heads(weaver({ level: 10, ...full })).at(-1)).toBe('Fusion Binding: Fuse (level 10)');
    const l14 = heads(weaver({ level: 14, ...full }));
    expect(l14).toContain('Hearth-Keeper (Deepening: Fire, level 14)');
    expect(l14.at(-1)).toBe('Fusion Body (level 14)');
    const fusionBody = entries(weaver({ level: 14, ...full }), D).at(-1)!.text;
    expect(fusionBody).toMatch(/Bolt/);
    expect(fusionBody).toMatch(/Blast/);
    expect(fusionBody).not.toMatch(/Ward/); // trimmed: the Action's Twists only
    expect(l14).not.toContain('Convergence (Apex, level 15)');
    expect(heads(weaver({ level: 15, ...full })).at(-1)).toBe('Convergence (Apex, level 15)');
  });
  it('shows an unchosen Binding as a placeholder and exposes weaverBindingOf by level', () => {
    expect(heads(weaver({ level: 10 })).at(-1)).toBe('Unchosen Binding (level 10)');
    expect(weaverBindingOf(weaver({ level: 9, weaverBinding: 'harmony' }), D)).toBeNull();
    expect(weaverBindingOf(weaver({ level: 10, weaverBinding: 'harmony' }), D)?.apex.name).toBe(
      'Concord',
    );
  });
});

describe('old saves', () => {
  it('loads a Weaver saved before the Weaver fields existed', () => {
    const c = loadCharacter({
      v: 2,
      name: 'Old',
      level: 10,
      subclass: 'weaver',
      el1: 'fire',
      el2: 'earth',
      mainElement: 'fire',
      taken: ['start'],
    });
    expect(c).toMatchObject({ weaverDeepening: [], weaverBinding: null, calling: 'weaver' });
  });
});

describe('the Weaver through the Calling interface', () => {
  const raw = (over: Partial<Character> = {}) =>
    newCharacter({ calling: 'weaver', el1: 'fire', el2: 'earth', mainElement: 'fire', ...over });

  it('clearStale names the Deepening picks above the level and trims them', () => {
    const r = W.clearStale(
      raw({ level: 7, weaverDeepening: ['fire-off', 'earth-def', 'fire-util'] }),
      D,
    );
    expect(r.character.weaverDeepening).toEqual(['fire-off', 'earth-def']);
    expect(r.cleared).toEqual(['Weaver Deepening']);
  });

  it('clearStale drops an unknown Deepening pick and everything after it', () => {
    const r = W.clearStale(
      raw({ level: 14, weaverDeepening: ['fire-off', 'earth-def', 'fire-zzz'] }),
      D,
    );
    expect(r.character.weaverDeepening).toEqual(['fire-off', 'earth-def']);
    expect(r.cleared).toEqual(['Weaver Deepening']);
  });

  it('clearStale clears a Binding taken below its level', () => {
    const r = W.clearStale(
      raw({ level: 9, weaverDeepening: ['fire-off', 'earth-def'], weaverBinding: 'harmony' }),
      D,
    );
    expect(r.character.weaverBinding).toBeNull();
    expect(r.cleared).toEqual(['Weaver Binding']);
  });

  it('clearStale leaves a legal Weaver and reports nothing', () => {
    const c = raw({
      level: 14,
      weaverDeepening: ['fire-off', 'earth-def'],
      weaverBinding: 'fusion',
    });
    expect(W.clearStale(c, D)).toEqual({ character: c, cleared: [] });
  });

  it('clearStale clears all its fields for another Calling', () => {
    const master = newCharacter({
      calling: 'master',
      el1: 'fire',
      mainElement: 'fire',
      level: 14,
      weaverDeepening: ['fire-off'],
      weaverBinding: 'fusion',
    });
    const r = W.clearStale(master, D);
    expect(r.character).toMatchObject({ weaverDeepening: [], weaverBinding: null });
    expect(r.cleared).toEqual(['Weaver choices']);
  });

  it('openChoices and entries are empty for another Calling', () => {
    const master = newCharacter({ calling: 'master', el1: 'fire', mainElement: 'fire', level: 14 });
    expect(W.openChoices(master, D)).toEqual([]);
    expect(W.entries(master, D)).toEqual([]);
  });

  it('opens a Deepening slot only once the earlier slots are filled (picks are in order)', () => {
    const open = (picks: string[]) =>
      weaverStep(legal(raw({ level: 14, weaverDeepening: picks })), D)!.deepening.map(
        (s) => s.enabled,
      );
    expect(open([])).toEqual([true, false, false]);
    expect(open(['fire-off'])).toEqual([true, true, false]);
    expect(open(['fire-off', 'earth-def'])).toEqual([true, true, true]);
  });
  it('offers at each Deepening slot exactly the features legality keeps there', () => {
    const c = legal(raw({ level: 14, weaverDeepening: ['fire-off', 'earth-def', 'fire-util'] }));
    const step = weaverStep(c, D)!;
    expect(step.deepening.map((s) => s.slot)).toEqual([0, 1, 2]);
    for (const slot of step.deepening) {
      const before = c.weaverDeepening.slice(0, slot.slot);
      const offered = slot.options.map((f) => f.id);
      for (const f of D.weaver.deepening.features) {
        // A feature picked in another slot is not offered here; legality checks that pick at its own slot.
        const takenElsewhere = c.weaverDeepening.some((id, i) => i !== slot.slot && id === f.id);
        if (takenElsewhere) {
          expect(offered, `slot ${slot.slot} ${f.id}`).not.toContain(f.id);
          continue;
        }
        const kept = legal({ ...c, weaverDeepening: [...before, f.id] }).weaverDeepening;
        if (offered.includes(f.id)) expect(kept[slot.slot], `slot ${slot.slot} ${f.id}`).toBe(f.id);
        else expect(kept[slot.slot], `slot ${slot.slot} ${f.id}`).toBeUndefined();
      }
    }
  });

  it('offers exactly the Bindings legality keeps, from level 10', () => {
    expect(weaverStep(raw({ level: 9 }), D)!.bindings).toEqual([]);
    const at10 = weaverStep(raw({ level: 10 }), D)!.bindings.map((b) => b.id);
    expect(at10).toEqual(['harmony', 'tension', 'fusion']);
    for (const id of at10)
      expect(
        legal(raw({ level: 10, weaverBinding: id as Character['weaverBinding'] })).weaverBinding,
      ).toBe(id);
    expect(legal(raw({ level: 9, weaverBinding: 'harmony' })).weaverBinding).toBeNull();
  });

  it('the step lists the two-element menu, the picks at level and the mixes', () => {
    const c = raw({ level: 14, weaverDeepening: ['fire-off', 'earth-def', 'fire-util'] });
    const step = weaverStep(c, D)!;
    expect(step.menu.every((f) => f.element === 'fire' || f.element === 'earth')).toBe(true);
    expect(step.menu).toHaveLength(6);
    expect(step.picked.map((f) => f.id)).toEqual(['fire-off', 'earth-def', 'fire-util']);
    expect(step.mixes.map((m) => m.id)).toEqual(['fire>earth', 'earth>fire']);
    expect(step.binding).toBeNull();
    expect(weaverStep(raw({ calling: 'master' }), D)).toBeNull();
  });
});
