// @vitest-environment jsdom
// DOM tests of the Name & Level step: the locked title, the Edit link and the one-time glow.
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { newCharacter, type Character } from '../../../core/character/character';
import { type GameData } from '../../../core/character/derived';
import { loadGameData } from '../../../data';
import { useStore } from '../../../state/store';
import { Basics } from './Basics';

const D: GameData = loadGameData();

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const roots: Root[] = [];
function mount(c: Character) {
  const host = document.createElement('div');
  document.body.append(host);
  const root = createRoot(host);
  roots.push(root);
  act(() => {
    root.render(createElement(Basics, { c, set: vi.fn(), d: D, sources: null }));
  });
  return host;
}

beforeEach(() => {
  useStore.setState({ lockedSteps: [] });
});
afterEach(() => {
  act(() => {
    for (const r of roots.splice(0)) r.unmount();
  });
  document.body.innerHTML = '';
});

const named = (name: string) => ({ ...newCharacter(), name });
const title = (host: HTMLElement) => host.querySelector<HTMLElement>('h2.basics-name');
/** The name field: the only text input of the step (sources are checkboxes in chips). */
const nameInput = (host: HTMLElement) =>
  host.querySelector<HTMLInputElement>('.basics-hero input:not([type])');
const edit = (host: HTMLElement) =>
  [...host.querySelectorAll('button')].find((b) => b.textContent === 'Edit');

describe('Basics: name first', () => {
  it('puts a "Name your character" call to action before the level and sources', () => {
    const host = mount(named(''));
    const hero = host.querySelector('.basics-hero')!;
    expect(hero.textContent).toContain('Name your character');
    expect(nameInput(host)?.placeholder).not.toBe('');
    const rest = host.querySelector('.basics-details')!;
    expect(hero.compareDocumentPosition(rest) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(rest.querySelector('[role="slider"]')).not.toBeNull();
  });

  it('has no optional wording left', () => {
    for (const lvl of [1, 5]) {
      const host = mount({ ...named('Aria'), level: lvl });
      expect(host.textContent?.toLowerCase()).not.toContain('optional');
      expect(host.textContent).not.toContain('Nothing here is needed');
    }
  });
});

describe('Basics: name and level', () => {
  it('shows the name as an input and the level slider while the step is open', () => {
    const host = mount(named('Aria'));
    const input = nameInput(host);
    expect(input?.value).toBe('Aria');
    expect(title(host)).toBeNull();
    expect(edit(host)).toBeUndefined();
    expect(host.querySelector('[role="slider"]')).not.toBeNull();
  });

  it('shows the locked name as a title with an Edit link, and Edit gives the input back', () => {
    useStore.setState({ lockedSteps: ['basics'] });
    const host = mount(named('Aria'));
    expect(title(host)?.textContent).toBe('Aria');
    expect(nameInput(host)).toBeNull();

    act(() => {
      edit(host)!.click();
    });
    const input = nameInput(host);
    expect(input?.value).toBe('Aria');
    expect(title(host)).toBeNull();
  });

  it('does not glow when the step is already locked on mount', () => {
    useStore.setState({ lockedSteps: ['basics'] });
    const host = mount(named('Aria'));
    expect(title(host)?.classList.contains('name-pulse')).toBe(false);
  });

  it('glows the name once when the step becomes locked while it is on screen', () => {
    const host = mount(named('Aria'));
    expect(title(host)).toBeNull();

    act(() => {
      useStore.setState({ lockedSteps: ['basics'] });
    });
    expect(title(host)?.classList.contains('name-pulse')).toBe(true);
  });
});
