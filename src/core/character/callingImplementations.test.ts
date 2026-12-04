import { describe, expect, it } from 'vitest';
import { loadGameData } from '../../data';
import { implementationFor } from './calling';
import { computeDerived } from './derived';
import { newCharacter } from './character';
import { BASE_ELEMENTS, isWeaverPair } from '../config';

const D = loadGameData();

describe('Calling implementations (the shared interface)', () => {
  const choice =
    'Master: your element. Weaver: one of your two elements, chosen each time. Spirit: Light or Dark, chosen each time.';
  it('gives each Calling its display name and short description', () => {
    expect(implementationFor('master').name).toBe('Master');
    expect(implementationFor('weaver').name).toBe('Weaver');
    expect(implementationFor('spirit').name).toBe('Spirit');
    expect(implementationFor('master').description).toBe(
      'Master: one element of the six. Full element-band access. +1 chakra at every even level.',
    );
    expect(implementationFor('weaver').description).toBe(
      'Weaver: two elements, one main. Weaver-only tree connections; own Boundary wedges at level 15.',
    );
    expect(implementationFor('spirit').description).toBe(
      'Spirit: Light and Dark. Main ability is Wisdom. +1 chakra every third level.',
    );
  });
  it('keeps only the chosen Calling of a labelled text', () => {
    expect(implementationFor('master').clause(choice)).toBe('Master: your element.');
    expect(implementationFor('weaver').clause(choice)).toBe(
      'Weaver: one of your two elements, chosen each time.',
    );
    expect(implementationFor('spirit').clause(choice)).toBe(
      'Spirit: Light or Dark, chosen each time.',
    );
  });
  it('keeps only the chosen Calling of a bracketed text', () => {
    const t =
      'Choose one of three paths: Master (one element of the 6), Weaver (two elements that are not opposites, one of them your main element) or Spirit (Light and Dark; main ability Wisdom). Affinities act as subclasses.';
    expect(implementationFor('weaver').clause(t)).toBe(
      'Weaver: two elements that are not opposites, one of them your main element.',
    );
    expect(implementationFor('spirit').clause(t)).toBe(
      'Spirit: Light and Dark; main ability Wisdom.',
    );
    expect(implementationFor('master').clause(t)).not.toMatch(/Weaver|Spirit/);
  });
  it('returns an unrelated text whole', () => {
    expect(implementationFor('weaver').clause('Chi is your class resource.')).toBe(
      'Chi is your class resource.',
    );
  });
  it('filters the real class data for every Calling without leaking another Calling', () => {
    const calling = D.cls.features.find((f) => f.name === 'Elemental Calling')!.text;
    for (const [me, others] of [
      ['master', ['Weaver', 'Spirit']],
      ['weaver', ['Master', 'Spirit']],
      ['spirit', ['Master', 'Weaver']],
    ] as const) {
      for (const text of [calling, D.cls.elementBending.elementChoice]) {
        const out = implementationFor(me).clause(text);
        for (const o of others) expect(out, `${me}: ${out}`).not.toContain(o);
      }
    }
  });
});

describe('Calling implementations: the Affinity members', () => {
  it('Master: one element, its ability, its damage types and no Weaver pair', () => {
    const c = newCharacter({ calling: 'master', el1: 'fire', el2: 'water', mainElement: 'fire' });
    const m = implementationFor('master');
    expect(m.primaryElements(c)).toEqual(['fire']);
    expect(m.affinityLabel(c)).toBe('Fire');
    expect(m.mainAbility(c, D.cls)).toBe(D.cls.elementAbility.fire);
    expect(m.damageTypes(c, D)).toEqual(['fire']);
    const settled = m.settleAffinity(
      newCharacter({
        calling: 'master',
        el1: 'water',
        el2: 'fire',
        mainElement: 'fire',
      }),
    );
    expect(settled.el1).toBe('water');
    expect(settled.mainElement).toBe('water');
    expect('secondaryElement' in settled).toBe(false);
  });
  it('Weaver: two non-opposite elements, label, both damage types, and opposites settled', () => {
    const c = newCharacter({ calling: 'weaver', el1: 'fire', el2: 'earth', mainElement: 'fire' });
    const w = implementationFor('weaver');
    expect(w.primaryElements(c)).toEqual(['fire', 'earth']);
    expect(w.affinityLabel(c)).toBe('Fire + Earth');
    expect(w.mainAbility(c, D.cls)).toBe(D.cls.elementAbility.fire);
    expect(w.damageTypes(c, D)).toEqual(
      expect.arrayContaining(['fire', 'bludgeoning', 'piercing', 'slashing']),
    );
    const opposite = w.settleAffinity(
      newCharacter({ calling: 'weaver', el1: 'fire', el2: 'water', mainElement: 'water' }),
    );
    expect(opposite.el1).toBe('fire');
    expect(isWeaverPair(opposite.el1, opposite.el2)).toBe(true);
    expect(opposite.mainElement === opposite.el1 || opposite.mainElement === opposite.el2).toBe(
      true,
    );
  });
  it('Spirit: fixed Light and Dark, Wisdom, and settled whatever was stored', () => {
    const c = newCharacter({ calling: 'spirit', el1: 'fire', el2: 'earth', mainElement: 'fire' });
    const s = implementationFor('spirit');
    expect(s.primaryElements(c)).toEqual(['light', 'dark']);
    expect(s.affinityLabel(c)).toBe('Light + Dark');
    expect(s.mainAbility(c, D.cls)).toBe('wis');
    expect(s.damageTypes(c, D)).toEqual(expect.arrayContaining(['radiant', 'necrotic']));
    const settled = s.settleAffinity(c);
    expect([settled.el1, settled.el2, settled.mainElement]).toEqual(['light', 'dark', 'light']);
  });
});

describe('Elemental Ward and Elemental Resistance agree (every legal Calling and Affinity)', () => {
  // Each legal Affinity: a Master's element, a Weaver's non-opposite pair with either element as the main one, a Spirit's Light and Dark.
  const affinities = [
    ...BASE_ELEMENTS.map((e) =>
      newCharacter({ calling: 'master', el1: e, mainElement: e, level: 18 }),
    ),
    ...BASE_ELEMENTS.flatMap((a) =>
      BASE_ELEMENTS.filter((b) => b !== a && isWeaverPair(a, b)).flatMap((b) => [
        newCharacter({ calling: 'weaver', el1: a, el2: b, mainElement: a, level: 18 }),
        newCharacter({ calling: 'weaver', el1: a, el2: b, mainElement: b, level: 18 }),
      ]),
    ),
    newCharacter({ calling: 'spirit', el1: 'light', el2: 'dark', mainElement: 'light', level: 18 }),
  ];
  /** The damage types the class table gives one element, read straight from the table. */
  const damageOf = (element: string): string[] =>
    (D.cls.elementBending.elements as Record<string, { damage: string[] } | undefined>)[element]
      ?.damage ?? [];

  it("the Ward covers the damage types of all the Calling's elements, and Elemental Resistance is exactly the main element's share of that answer", () => {
    expect(affinities.length).toBeGreaterThan(10);
    for (const c of affinities) {
      const impl = implementationFor(c.calling);
      const label = [c.calling, c.el1, c.el2, c.mainElement];
      // A Spirit has no main element: its Resistance is radiant or necrotic, so its whole answer.
      const elements =
        c.calling === 'spirit'
          ? ['light', 'dark']
          : c.calling === 'weaver'
            ? [c.el1, c.el2]
            : [c.el1];
      const answer = [...new Set(impl.damageTypes(c, D))].sort();
      const table = [...new Set(elements.flatMap(damageOf))].sort();
      const mainShare =
        c.calling === 'spirit' ? answer : answer.filter((t) => damageOf(c.mainElement).includes(t));
      const ward = [...computeDerived(c, D).ward!.wardTypes].sort();
      const resistance = [...impl.resistanceOptions(c, D)].sort();
      expect([...label, answer]).toEqual([...label, table]);
      expect([...label, ward]).toEqual([...label, answer]);
      expect([...label, resistance]).toEqual([...label, mainShare]);
    }
  });
});

describe('Calling implementations: the secondary element and the Affinity issue', () => {
  it('Weaver: the secondary is the pair element that is not the main one; the others have none', () => {
    const w = implementationFor('weaver');
    const pair = { calling: 'weaver' as const, el1: 'fire' as const, el2: 'earth' as const };
    expect(w.secondaryElement(newCharacter({ ...pair, mainElement: 'fire' }))).toBe('earth');
    expect(w.secondaryElement(newCharacter({ ...pair, mainElement: 'earth' }))).toBe('fire');
    const stored = { calling: 'master' as const, el1: 'fire' as const };
    expect(implementationFor('master').secondaryElement(newCharacter(stored))).toBeNull();
    expect(
      implementationFor('spirit').secondaryElement(newCharacter({ ...stored, calling: 'spirit' })),
    ).toBeNull();
  });
  it('Weaver: names an equal pair and an opposite pair, and is silent for a legal pair', () => {
    const w = implementationFor('weaver');
    expect(w.affinityIssue(newCharacter({ calling: 'weaver', el1: 'fire', el2: 'fire' }))).toBe(
      'A Weaver needs two different elements',
    );
    expect(w.affinityIssue(newCharacter({ calling: 'weaver', el1: 'fire', el2: 'water' }))).toBe(
      'A Weaver cannot pair opposite elements (Fire/Water, Metal/Wood, Earth/Air)',
    );
    expect(
      w.affinityIssue(newCharacter({ calling: 'weaver', el1: 'fire', el2: 'earth' })),
    ).toBeNull();
  });
  it('Master and Spirit have no Affinity issue whatever is stored', () => {
    const stored = { el1: 'fire' as const, el2: 'fire' as const };
    expect(
      implementationFor('master').affinityIssue(newCharacter({ calling: 'master', ...stored })),
    ).toBeNull();
    expect(
      implementationFor('spirit').affinityIssue(newCharacter({ calling: 'spirit', ...stored })),
    ).toBeNull();
  });
});

describe('Calling step pickers (the view the step renders)', () => {
  it('Master: one element, and no main element or blend note', () => {
    expect(
      implementationFor('master').affinityPickers(newCharacter({ calling: 'master', el1: 'fire' })),
    ).toEqual({
      elements: 'one',
      elementsNote: null,
      mainElement: false,
      blendNote: null,
    });
  });
  it('Spirit: no element pickers, and the note the step shows in their place', () => {
    const p = implementationFor('spirit').affinityPickers(newCharacter({ calling: 'spirit' }));
    expect(p.elements).toBe('none');
    expect(p.elementsNote).toMatch(/Light and Dark/);
    expect(p).toMatchObject({ mainElement: false, blendNote: null });
  });
  it('Weaver: a pair of elements, a main element and the blend note', () => {
    const p = implementationFor('weaver').affinityPickers(
      newCharacter({ calling: 'weaver', el1: 'fire', el2: 'earth' }),
    );
    expect(p).toMatchObject({
      elements: 'pair',
      elementsNote: null,
      mainElement: true,
    });
    expect(p).not.toHaveProperty('secondary');
    expect(p.blendNote).toMatch(/blend mode/);
  });
});
