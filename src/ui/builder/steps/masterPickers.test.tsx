// @vitest-environment jsdom
// DOM tests of the Master's Rite and Imprint in the Calling step (the store's update path: makeLegal).
import { act, createElement, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, describe, expect, it } from 'vitest';
import { buildTree } from '../../../core/buildTree';
import { newCharacter, type Character } from '../../../core/character/character';
import { makeLegal } from '../../../core/character/legal';
import { subElementOptions } from '../../../core/character/callingMaster';
import { type GameData } from '../../../core/character/derived';
import { loadGameData } from '../../../data';
import { MasterCalling } from './Calling';
import { ddChoose, ddOptions, ddValue } from './dropdownTest';

const D: GameData = loadGameData();
const TREE = buildTree();

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let latest: Character;
let edit: (fn: (x: Character) => Character) => void;

/** Mirrors the store: every change goes through makeLegal before it is kept. */
function Harness({ start, d }: { start: Character; d: GameData }) {
  const [c, setC] = useState(start);
  latest = c;
  const set = (fn: (x: Character) => Character) => setC((x) => makeLegal(fn(x), TREE, d).character);
  edit = set;
  return createElement(MasterCalling, { c, set, d });
}

const roots: Root[] = [];
function mount(start: Character) {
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

/** The field whose label is exactly `label`, or undefined when it is not shown. */
function field(host: HTMLElement, label: string): HTMLLabelElement | undefined {
  return [...host.querySelectorAll<HTMLLabelElement>('label.field')].find(
    (l) => (l.querySelector('span')?.textContent ?? '') === label,
  );
}
const riteBox = (host: HTMLElement) =>
  host.querySelector<HTMLInputElement>('input[type="checkbox"]');

describe('Master Rite and Imprint (Calling step)', () => {
  it('shows no Rite controls below the Rite level', () => {
    const host = mount(
      newCharacter({ calling: 'master', el1: 'fire', level: 9, subElement: 'plasma' }),
    );
    expect(riteBox(host)).toBeNull();
    expect(field(host, 'Imprint')).toBeUndefined();
  });

  it('at the Rite level shows the Rite with its label, and no Imprint until the Rite is completed', () => {
    const sub = subElementOptions(newCharacter({ el1: 'fire' }), D).find((s) => s.id === 'plasma')!;
    const host = mount(
      newCharacter({ calling: 'master', el1: 'fire', level: 10, subElement: 'plasma' }),
    );
    const label = sub.rite === 'practice' ? 'Practice' : 'Communion';
    expect(riteBox(host)).not.toBeNull();
    expect(riteBox(host)!.checked).toBe(false);
    expect(host.textContent).toContain(`${label} completed`);
    expect(host.textContent).toContain(`${label} (Rite, level ${D.calling.levels.rite})`);
    expect(field(host, 'Imprint')).toBeUndefined();
  });

  it('completing the Rite offers the sub-element Imprints and storing one keeps the Rite', () => {
    const host = mount(
      newCharacter({ calling: 'master', el1: 'fire', level: 10, subElement: 'plasma' }),
    );
    const sub = subElementOptions(latest, D).find((s) => s.id === 'plasma')!;
    act(() => riteBox(host)!.click());
    expect(latest.riteSubElement).toBe('plasma');
    const imprint = field(host, 'Imprint')!;
    const values = ddOptions(imprint)
      .map((o) => o.value)
      .filter((v) => v !== '');
    expect(values).toEqual(sub.imprints.map((i) => i.id));
    ddChoose(imprint, sub.imprints[0]!.id);
    expect(latest.imprint).toBe(sub.imprints[0]!.id);
    expect(riteBox(host)!.checked).toBe(true);
  });

  it('a Master with an unchanged sub-element keeps its Rite and Imprint through other edits', () => {
    const sub = subElementOptions(newCharacter({ el1: 'fire' }), D).find((s) => s.id === 'plasma')!;
    const host = mount(
      newCharacter({
        calling: 'master',
        el1: 'fire',
        level: 10,
        subElement: 'plasma',
        riteSubElement: 'plasma',
        imprint: sub.imprints[0]!.id,
      }),
    );
    act(() => edit((x) => ({ ...x, notes: 'an unrelated edit' })));
    expect(latest).toMatchObject({
      subElement: 'plasma',
      riteSubElement: 'plasma',
      imprint: sub.imprints[0]!.id,
    });
    expect(riteBox(host)!.checked).toBe(true);
    const imprint = field(host, 'Imprint')!;
    expect(ddValue(imprint)).toBe(sub.imprints[0]!.id);
  });
});
