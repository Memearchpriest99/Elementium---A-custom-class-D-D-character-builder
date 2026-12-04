// @vitest-environment jsdom
// DOM tests of the Weaver pickers in the Calling step (the store's update path: makeLegal).
import { act, createElement, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, describe, expect, it } from 'vitest';
import { BASE_ELEMENTS, EL_NAME, isWeaverPair, type Element } from '../../../core/config';
import { buildTree } from '../../../core/buildTree';
import { newCharacter, type Character } from '../../../core/character/character';
import { makeLegal } from '../../../core/character/legal';
import { weaverMixes } from '../../../core/character/callingWeaver';
import { type GameData } from '../../../core/character/derived';
import { loadGameData } from '../../../data';
import { Affinity, WeaverCalling } from './Calling';
import { ddChoose, ddOptions, ddValue } from './dropdownTest';

const D = loadGameData();
const TREE = buildTree();

/** The legal second elements for each first element (the opposite-pair rule written out, not read from the code under test). */
const LEGAL_SECOND: Record<Element, Element[]> = {
  fire: ['wood', 'earth', 'metal', 'air'],
  water: ['wood', 'earth', 'metal', 'air'],
  wood: ['fire', 'water', 'earth', 'air'],
  metal: ['fire', 'water', 'earth', 'air'],
  earth: ['fire', 'water', 'wood', 'metal'],
  air: ['fire', 'water', 'wood', 'metal'],
} as Record<Element, Element[]>;

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let latest: Character;
let view: 'affinity' | 'calling' = 'affinity';

/** Mirrors the store: every change goes through makeLegal before it is kept. */
function Harness({ start, d }: { start: Character; d: GameData }) {
  const [c, setC] = useState(start);
  latest = c;
  const set = (fn: (x: Character) => Character) => setC((x) => makeLegal(fn(x), TREE, d).character);
  return view === 'affinity'
    ? createElement(Affinity, { c, set, d, sources: null })
    : createElement(WeaverCalling, { c, set, d });
}

const roots: Root[] = [];
function mount(start: Character, mode: typeof view) {
  view = mode;
  const host = document.createElement('div');
  document.body.append(host);
  const root = createRoot(host);
  roots.push(root);
  act(() => {
    root.render(createElement(Harness, { start, d: D }));
  });
  return host;
}
afterEach(() => {
  act(() => {
    for (const r of roots.splice(0)) r.unmount();
  });
  document.body.innerHTML = '';
});

/**
 * A picker: a native select (Deepening, Binding) or a row of element buttons (role="radio", the element pickers). The
 * helpers below read and drive both the same way.
 */
type Picker = HTMLElement;
const isSelect = (p: Picker) => p.classList.contains('dropdown');

/** The picker of the field whose label starts with `label` (a select inside a label, or a radio group). */
function field(host: HTMLElement, label: string): Picker {
  const f = [...host.querySelectorAll('.field')].find((l) => {
    const t = l.querySelector('span')?.textContent ?? '';
    return t === label || t.startsWith(label + ' (') || t.startsWith(label + ': ');
  });
  if (!f) throw new Error(`no field "${label}"`);
  return (f.querySelector('.dropdown') ?? f.querySelector('[role="radiogroup"]')) as Picker;
}
const radios = (p: HTMLElement) => [...p.querySelectorAll<HTMLButtonElement>('[role="radio"]')];
const options = (p: Picker) =>
  isSelect(p)
    ? ddOptions(p)
    : radios(p).map((b) => ({
        value: b.dataset.value ?? '',
        label: b.querySelector('.element-icon-label')?.textContent ?? b.textContent ?? '',
        disabled: b.disabled,
      }));
const valueOf = (p: Picker) =>
  isSelect(p)
    ? ddValue(p)
    : (radios(p).find((b) => b.getAttribute('aria-checked') === 'true')?.dataset.value ?? '');
const enabled = (p: Picker) =>
  options(p)
    .filter((o) => !o.disabled && o.value !== '')
    .map((o) => o.value);
function choose(p: Picker, value: string) {
  if (isSelect(p)) return ddChoose(p, value);
  act(() =>
    radios(p)
      .find((b) => b.dataset.value === value)!
      .click(),
  );
}

describe('Weaver pickers (Calling step)', () => {
  it('offers a first and a second element, and a main element that is one of the two', () => {
    const host = mount(
      newCharacter({ calling: 'weaver', el1: 'fire', el2: 'earth', mainElement: 'fire' }),
      'affinity',
    );
    expect(valueOf(field(host, 'First element'))).toBe('fire');
    expect(valueOf(field(host, 'Second element'))).toBe('earth');
    const main = options(field(host, 'Main element'));
    expect(main.map((o) => o.value)).toEqual(['fire', 'earth']);
    expect(main.map((o) => o.label)).toEqual(['Fire', 'Earth']);
  });

  for (const first of BASE_ELEMENTS) {
    it(`second element for ${EL_NAME[first]} first: only the legal partners are enabled`, () => {
      const second = LEGAL_SECOND[first][0]!;
      const host = mount(
        newCharacter({ calling: 'weaver', el1: first, el2: second, mainElement: first }),
        'affinity',
      );
      const s = field(host, 'Second element');
      expect(enabled(s).sort()).toEqual([...LEGAL_SECOND[first]].sort());
      // the opposite (and the element itself) are disabled, not hidden
      expect(
        options(s)
          .filter((o) => o.disabled)
          .map((o) => o.value)
          .sort(),
      ).toEqual(BASE_ELEMENTS.filter((e) => !LEGAL_SECOND[first].includes(e)).sort());
      for (const e of BASE_ELEMENTS)
        expect(isWeaverPair(first, e)).toBe(LEGAL_SECOND[first].includes(e));
    });
  }

  it('an opposite element is a disabled button: clicking it changes nothing', () => {
    const host = mount(
      newCharacter({ calling: 'weaver', el1: 'fire', el2: 'earth', mainElement: 'fire' }),
      'affinity',
    );
    choose(field(host, 'Second element'), 'water'); // water is opposite fire
    expect(latest.el2).toBe('earth');
    expect(valueOf(field(host, 'Second element'))).toBe('earth');
  });

  it('choosing a second element stores it', () => {
    const host = mount(
      newCharacter({ calling: 'weaver', el1: 'fire', el2: 'earth', mainElement: 'fire' }),
      'affinity',
    );
    choose(field(host, 'Second element'), 'metal');
    expect(latest.el2).toBe('metal');
    expect(latest.el1).toBe('fire');
    expect(valueOf(field(host, 'Second element'))).toBe('metal');
  });

  it('changing the first element to the opposite of the second moves the second to a legal partner', () => {
    const host = mount(
      newCharacter({ calling: 'weaver', el1: 'fire', el2: 'earth', mainElement: 'fire' }),
      'affinity',
    );
    choose(field(host, 'First element'), 'air'); // air is opposite earth
    expect(latest.el1).toBe('air');
    expect(latest.el2).not.toBe('earth');
    expect(isWeaverPair(latest.el1, latest.el2)).toBe(true);
    expect(valueOf(field(host, 'Second element'))).toBe(latest.el2);
    expect([latest.el1, latest.el2]).toContain(latest.mainElement);
  });

  it('the main element is always one of the pair, also after the first element changes', () => {
    const host = mount(
      newCharacter({ calling: 'weaver', el1: 'wood', el2: 'fire', mainElement: 'wood' }),
      'affinity',
    );
    choose(field(host, 'Main element'), 'fire');
    expect(latest.mainElement).toBe('fire');
    choose(field(host, 'First element'), 'earth'); // fire is still the second element here, so the main stays legal
    expect([latest.el1, latest.el2]).toContain(latest.mainElement);
  });

  it('has no secondary element picker: it is the pair element that is not the main one', () => {
    const host = mount(
      newCharacter({ calling: 'weaver', el1: 'fire', el2: 'earth', mainElement: 'fire' }),
      'affinity',
    );
    expect(() => field(host, 'Secondary element')).toThrow();
  });

  it('a Master has one element field, no second element, no main element picker', () => {
    const host = mount(
      newCharacter({ calling: 'master', el1: 'water', mainElement: 'water' }),
      'affinity',
    );
    expect(valueOf(field(host, 'Element'))).toBe('water');
    expect(() => field(host, 'Second element')).toThrow();
    expect(() => field(host, 'Main element')).toThrow();
  });
});

describe('Weaver Calling step: Deepening pickers and mix cards', () => {
  it("level 7: one Deepening picker per element, offering only that element's features", () => {
    const host = mount(
      newCharacter({
        calling: 'weaver',
        level: 7,
        el1: 'fire',
        el2: 'earth',
        mainElement: 'fire',
      }),
      'calling',
    );
    const slot0 = field(host, 'Level 7: Fire feature');
    const slot1 = field(host, 'Level 7: Earth feature');
    expect(enabled(slot0).length).toBeGreaterThan(0);
    for (const v of enabled(slot0)) expect(v.startsWith('fire-')).toBe(true);
    for (const v of enabled(slot1)) expect(v.startsWith('earth-')).toBe(true);
    choose(slot0, enabled(slot0)[0]!);
    expect(latest.weaverDeepening[0]).toBe(enabled(slot0)[0]);
  });

  it('the mix cards for the pair are listed with their names, as the step shows them', () => {
    const c = newCharacter({
      calling: 'weaver',
      level: 3,
      el1: 'fire',
      el2: 'earth',
      mainElement: 'fire',
    });
    const host = mount(c, 'calling');
    const cards = [...host.querySelectorAll('details > summary')].map((s) => s.textContent ?? '');
    for (const m of weaverMixes(c, D)) expect(cards.some((t) => t.startsWith(m.name))).toBe(true);
    expect(host.textContent).toContain('Weave');
  });

  it('a Deepening slot is disabled while an earlier one is open, and a pick made there is refused', () => {
    const host = mount(
      newCharacter({
        calling: 'weaver',
        level: 14,
        el1: 'fire',
        el2: 'earth',
        mainElement: 'fire',
      }),
      'calling',
    );
    expect(enabled(field(host, 'Level 7: Earth feature'))).toEqual([]);
    choose(field(host, 'Level 7: Earth feature'), 'earth-def');
    expect(latest.weaverDeepening).toEqual([]);
  });

  it('a pick lands at its own slot, and clearing a slot clears the slots after it', () => {
    const host = mount(
      newCharacter({
        calling: 'weaver',
        level: 14,
        el1: 'fire',
        el2: 'earth',
        mainElement: 'fire',
        weaverDeepening: ['fire-off', 'earth-def'],
      }),
      'calling',
    );
    choose(field(host, 'Level 14: one more, either element'), 'fire-util');
    expect(latest.weaverDeepening).toEqual(['fire-off', 'earth-def', 'fire-util']);
    choose(field(host, 'Level 7: Fire feature'), '');
    expect(latest.weaverDeepening).toEqual([]);
  });
});
