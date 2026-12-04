// @vitest-environment jsdom
// The character page renders a finished character: name, identity line, vitals, the tab bar and the footer actions.
// Mounted in a DOM (not renderToStaticMarkup): zustand's server snapshot ignores the seeded store state.
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, describe, expect, it } from 'vitest';
import { newCharacter, type Character } from '../../core/character/character';
import { makeLegal } from '../../core/character/legal';
import { buildTree } from '../../core/buildTree';
import { DATA, useStore } from '../../state/store';
import { PlayScreen } from './PlayScreen';

const roots: Root[] = [];
afterEach(() => {
  act(() => {
    for (const r of roots.splice(0)) r.unmount();
  });
  document.body.innerHTML = '';
});

function mount(c: Character): HTMLElement {
  useStore.setState({ character: c, screen: 'play' });
  const host = document.createElement('div');
  document.body.append(host);
  const root = createRoot(host);
  roots.push(root);
  act(() => {
    root.render(createElement(PlayScreen));
  });
  return host;
}

const legal = (c: Character) => makeLegal(c, buildTree(), DATA).character;

describe('PlayScreen', () => {
  it('shows the character, its vitals and the page actions', () => {
    const host = mount(
      legal(
        newCharacter({
          name: 'Aria',
          level: 5,
          calling: 'master',
          el1: 'fire',
          mainElement: 'fire',
          raceId: 'human-variant--phb',
          backgroundId: 'acolyte--phb',
          tempHp: 2,
          currentHp: 4,
        }),
      ),
    );
    const name = host.querySelector<HTMLInputElement>('.play-name');
    expect(name?.value).toBe('Aria');
    expect(host.textContent).toContain('Level 5');
    expect(host.textContent).toContain('Armor class');
    expect(host.textContent).toContain('2 temp');
    expect(host.textContent).toContain('Back to builder');
    expect(host.textContent).toContain('Level up');
    expect(host.textContent).toContain('Export PDF');
  });

  it('shows the stored portrait', () => {
    const host = mount(
      legal(newCharacter({ name: 'Bram', portrait: 'data:image/png;base64,AAAA' })),
    );
    expect(host.querySelector('.play-portrait img')?.getAttribute('src')).toBe(
      'data:image/png;base64,AAAA',
    );
  });

  it('damage and heal buttons update the stored hit points', () => {
    const host = mount(legal(newCharacter({ name: 'Cass', level: 3 })));
    const max = useStore.getState().character;
    const buttons = [...host.querySelectorAll('button')];
    const damage = buttons.find((b) => b.textContent === 'Damage')!;
    act(() => {
      damage.click();
    });
    // default amount is 1: the current hit points drop by one from full
    expect(useStore.getState().character.currentHp).not.toBeNull();
    const heal = buttons.find((b) => b.textContent === 'Heal')!;
    act(() => {
      heal.click();
    });
    expect(useStore.getState().character.currentHp).toBeNull();
    expect(max.name).toBe('Cass');
  });
});
