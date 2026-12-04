// @vitest-environment jsdom
// DOM tests of the Spirit's beat pickers in the Calling step (the store's update path: makeLegal).
import { act, createElement, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, describe, expect, it } from 'vitest';
import { buildTree } from '../../../core/buildTree';
import { newCharacter, type Character } from '../../../core/character/character';
import { makeLegal } from '../../../core/character/legal';
import { type GameData } from '../../../core/character/derived';
import { loadGameData } from '../../../data';
import { SpiritCalling } from './Calling';
import { ddChoose, ddEnabled } from './dropdownTest';

const D = loadGameData();
const TREE = buildTree();

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let latest: Character;

/** Mirrors the store: every change goes through makeLegal before it is kept. */
function Harness({ start, d }: { start: Character; d: GameData }) {
  const [c, setC] = useState(start);
  latest = c;
  const set = (fn: (x: Character) => Character) => setC((x) => makeLegal(fn(x), TREE, d).character);
  return createElement(SpiritCalling, { c, set, d });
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

/** The select of the beat whose label starts with `Level N:`. */
function beat(host: HTMLElement, level: number): Element {
  const f = [...host.querySelectorAll('label.field')].find((l) =>
    (l.querySelector('span')?.textContent ?? '').startsWith(`Level ${level}:`),
  );
  if (!f) throw new Error(`no beat at level ${level}`);
  return f;
}
const enabledValues = ddEnabled;
const choose = ddChoose;

describe('Spirit beat pickers (Calling step)', () => {
  it('a later beat is disabled while an earlier one is open, and a pick made there is refused', () => {
    const host = mount(newCharacter({ calling: 'spirit', level: 7 }));
    expect(enabledValues(beat(host, 3))).toEqual(['light', 'dark']);
    expect(enabledValues(beat(host, 7))).toEqual([]);
    // A change event on the disabled beat (a level-7 pick while level 3 is empty) must not land at index 0.
    choose(beat(host, 7), 'dark');
    expect(latest.spiritPicks).toEqual([]);
  });

  it('picks land in beat order: the level-7 beat opens after the level-3 pick and stores its own index', () => {
    const host = mount(newCharacter({ calling: 'spirit', level: 7, spiritPicks: ['dark'] }));
    expect(enabledValues(beat(host, 7))).toEqual(['light', 'dark']);
    choose(beat(host, 7), 'light');
    expect(latest.spiritPicks).toEqual(['dark', 'light']);
  });

  it('changing an earlier beat keeps the later pick', () => {
    const host = mount(
      newCharacter({ calling: 'spirit', level: 7, spiritPicks: ['dark', 'light'] }),
    );
    choose(beat(host, 3), 'light');
    expect(latest.spiritPicks).toEqual(['light', 'light']);
  });

  it('clearing a beat clears it and the beats after it, leaving no gap', () => {
    const host = mount(
      newCharacter({ calling: 'spirit', level: 7, spiritPicks: ['dark', 'light'] }),
    );
    choose(beat(host, 3), '');
    expect(latest.spiritPicks).toEqual([]);
  });
});

describe('Spirit second taste (element buttons)', () => {
  /** The radio group of the field whose label starts with `label`. */
  const group = (host: HTMLElement, label: string) => {
    const f = [...host.querySelectorAll('.field')].find((l) =>
      (l.querySelector('span')?.textContent ?? '').startsWith(label),
    );
    if (!f) throw new Error(`no field "${label}"`);
    return [...f.querySelectorAll<HTMLButtonElement>('[role="radio"]')];
  };

  it('offers the six base elements as icon buttons and stores the one clicked', () => {
    const host = mount(newCharacter({ calling: 'spirit', level: 20 }));
    const buttons = group(host, `Level ${D.spirit.levels.apex}: second taste`);
    expect(buttons.map((b) => b.dataset.value).sort()).toEqual(
      ['air', 'earth', 'fire', 'metal', 'water', 'wood'].sort(),
    );
    expect(buttons.every((b) => b.getAttribute('aria-checked') === 'false')).toBe(true);
    act(() => buttons.find((b) => b.dataset.value === 'water')!.click());
    expect(latest.spiritTaste).toBe('water');
    const after = group(host, `Level ${D.spirit.levels.apex}: second taste`);
    expect(after.find((b) => b.dataset.value === 'water')?.getAttribute('aria-checked')).toBe(
      'true',
    );
  });
});
