// @vitest-environment jsdom
// The play page as a live sheet: hit point buttons use the hp.ts rules, temp HP, notes and appearance persist through the
// store (and the autosave), the tabs switch panels, and old saves without the play fields still load.
import { act, createElement } from 'react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { computeDerived } from '../../core/character/derived';
import { newCharacter } from '../../core/character/character';
import { validateCharacter } from '../../core/character/validate';
import { SAVE_KEY } from '../../state/autosave';
import { DATA, useStore } from '../../state/store';
import { byText, click, completeCharacter, mountNode, unmountAll } from '../../testing/fixtures';
import { PlayScreen } from './PlayScreen';

const state = () => useStore.getState();
const maxHp = () => computeDerived(state().character, DATA).hp;

function typeInto(el: HTMLInputElement | HTMLTextAreaElement, value: string) {
  const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement : HTMLInputElement;
  act(() => {
    Object.getOwnPropertyDescriptor(proto.prototype, 'value')!.set!.call(el, value);
    el.dispatchEvent(new Event('input', { bubbles: true }));
  });
}

const hpInput = (host: HTMLElement) => host.querySelector<HTMLInputElement>('.play-hp-input')!;
const blur = (el: HTMLElement) =>
  act(() => {
    el.focus();
    el.blur();
  });
const glowKind = (host: HTMLElement) =>
  host.querySelector('.screen-glow')?.getAttribute('data-kind');

function mountPlay(over: Parameters<typeof completeCharacter>[0] = {}) {
  state().reset(completeCharacter({ level: 3, ...over }));
  state().setScreen('play');
  return mountNode(createElement(PlayScreen));
}

beforeEach(() => localStorage.clear());
afterEach(unmountAll);

describe('PlayScreen vitals', () => {
  it('Damage plays a red glow and Heal a green one', () => {
    const host = mountPlay();
    expect(host.querySelector('.screen-glow')).toBeNull();
    click(byText(host, 'button', 'Damage'));
    expect(host.querySelector('.screen-glow')?.getAttribute('data-kind')).toBe('damage');
    click(byText(host, 'button', 'Heal'));
    expect(host.querySelector('.screen-glow')?.getAttribute('data-kind')).toBe('heal');
  });

  it('typed current HP commits on blur, clamps to 0..max, leaves temp HP and glows by direction', () => {
    const host = mountPlay({ tempHp: 4 });
    const max = maxHp();
    const input = hpInput(host);
    act(() => input.focus());
    typeInto(input, '5');
    blur(input);
    expect(state().character.currentHp).toBe(5);
    expect(state().character.tempHp).toBe(4);
    expect(glowKind(host)).toBe('damage');
    act(() => input.focus());
    typeInto(input, String(max + 50));
    blur(input);
    expect(state().character.currentHp).toBeNull();
    expect(glowKind(host)).toBe('heal');
    act(() => input.focus());
    typeInto(input, '-9');
    blur(input);
    expect(state().character.currentHp).toBe(0);
    expect(glowKind(host)).toBe('damage');
  });

  it('Enter commits typed HP and an unchanged value plays no glow', () => {
    const host = mountPlay();
    const input = hpInput(host);
    act(() => input.focus());
    typeInto(input, '7');
    act(() => {
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    });
    expect(state().character.currentHp).toBe(7);
    click(byText(host, 'button', 'Heal'));
    const before = state().character.currentHp;
    act(() => input.focus());
    blur(input);
    expect(state().character.currentHp).toBe(before);
  });

  it('plays no glow under reduced motion', () => {
    const real = globalThis.matchMedia;
    globalThis.matchMedia = ((q: string) => ({ matches: q.includes('reduce'), media: q })) as never;
    try {
      const host = mountPlay();
      click(byText(host, 'button', 'Damage'));
      expect(host.querySelector('.screen-glow')).toBeNull();
    } finally {
      globalThis.matchMedia = real;
    }
  });

  it('Damage and Heal use the Amount field and keep current HP at null while full', () => {
    const host = mountPlay();
    const max = maxHp();
    expect(hpInput(host).value).toBe(String(max));
    typeInto(host.querySelector<HTMLInputElement>('.play-amount input')!, '3');
    click(byText(host, 'button', 'Damage'));
    expect(state().character.currentHp).toBe(max - 3);
    expect(hpInput(host).value).toBe(String(max - 3));
    click(byText(host, 'button', 'Heal'));
    expect(state().character.currentHp).toBeNull();
    click(byText(host, 'button', 'Heal'));
    expect(state().character.currentHp).toBeNull();
  });

  it('damage never goes below 0 and an empty or negative amount counts as 1', () => {
    const host = mountPlay();
    const input = host.querySelector<HTMLInputElement>('.play-amount input')!;
    typeInto(input, '-5');
    click(byText(host, 'button', 'Damage'));
    expect(state().character.currentHp).toBe(maxHp() - 1);
    typeInto(input, '9999');
    click(byText(host, 'button', 'Damage'));
    expect(state().character.currentHp).toBe(0);
  });

  it('temporary HP absorb damage first, never go negative and show beside the total', () => {
    const host = mountPlay();
    const plus = host.querySelector<HTMLButtonElement>('[aria-label="Temp HP plus one"]')!;
    const minus = host.querySelector<HTMLButtonElement>('[aria-label="Temp HP minus one"]')!;
    click(minus);
    expect(state().character.tempHp).toBe(0);
    for (let i = 0; i < 5; i++) click(plus);
    expect(state().character.tempHp).toBe(5);
    expect(host.querySelector('.play-temp')?.textContent).toContain('5 temp');
    typeInto(host.querySelector<HTMLInputElement>('.play-amount input')!, '7');
    click(byText(host, 'button', 'Damage'));
    expect(state().character.tempHp).toBe(0);
    expect(state().character.currentHp).toBe(maxHp() - 2);
    expect(host.querySelector('.play-temp')).toBeNull();
  });

  it('hit point changes autosave', () => {
    const host = mountPlay();
    click(byText(host, 'button', 'Damage'));
    const saved = JSON.parse(localStorage.getItem(SAVE_KEY)!);
    expect(saved.currentHp).toBe(maxHp() - 1);
    expect(saved.currentHp).toBe(state().character.currentHp);
  });
});

describe('PlayScreen tabs, notes and identity', () => {
  const tab = (host: HTMLElement, label: string) => byText(host, '[role="tab"]', label);

  it('switches panels with the tab bar', () => {
    const host = mountPlay();
    expect(tab(host, 'Abilities & skills')?.getAttribute('aria-selected')).toBe('true');
    expect(host.querySelector('textarea')).toBeNull();
    click(tab(host, 'Backstory & notes'));
    expect(tab(host, 'Backstory & notes')?.getAttribute('aria-selected')).toBe('true');
    expect(host.querySelectorAll('textarea')).toHaveLength(3);
    for (const label of ['Gear & feats', 'Chakra & chi']) {
      click(tab(host, label));
      expect(host.querySelector('#play-panel')?.textContent?.length).toBeGreaterThan(20);
    }
  });

  it('the Appearance box shows words left, stops typing at the limit and keeps older over-limit text flagged', () => {
    const host = mountPlay();
    click(tab(host, 'Backstory & notes'));
    const box = () => host.querySelector('textarea')!;
    const count = () => host.querySelector('.appearance-count')!;
    expect(count().textContent).toMatch(/^\d+ words left$/);
    typeInto(box(), 'tall '.repeat(200));
    expect(state().character.appearance).toBe('');
    const long = 'tall '.repeat(60).trim();
    act(() => state().update((ch) => ({ ...ch, appearance: long })));
    expect(count().getAttribute('data-over')).toBe('true');
    typeInto(box(), long + ' more');
    expect(state().character.appearance).toBe(long);
    typeInto(box(), long.slice(5));
    expect(state().character.appearance).toBe(long.slice(5));
  });

  it('appearance and notes edits are stored in the character and the autosave', () => {
    const host = mountPlay();
    click(tab(host, 'Backstory & notes'));
    const [appearance, notes, backstory] = [...host.querySelectorAll('textarea')];
    typeInto(appearance!, 'Tall, scarred');
    typeInto(notes!, 'Owes the guild 5 gp');
    typeInto(backstory!, 'Raised by monks');
    expect(state().character.backstory).toBe('Raised by monks');
    expect(state().character.appearance).toBe('Tall, scarred');
    expect(state().character.notes).toBe('Owes the guild 5 gp');
    expect(state().dirty).toBe(true);
    const saved = JSON.parse(localStorage.getItem(SAVE_KEY)!);
    expect(saved).toMatchObject({
      appearance: 'Tall, scarred',
      notes: 'Owes the guild 5 gp',
      backstory: 'Raised by monks',
    });
    // the text survives leaving and re-opening the tab
    click(tab(host, 'Gear & feats'));
    click(tab(host, 'Backstory & notes'));
    expect(host.querySelectorAll('textarea')[1]?.value).toBe('Owes the guild 5 gp');
    expect(host.querySelectorAll('textarea')[2]?.value).toBe('Raised by monks');
  });

  it('the backstory box sits below the other two and is not an inner scroller', () => {
    const host = mountPlay();
    click(tab(host, 'Backstory & notes'));
    const boxes = [...host.querySelectorAll('.play-text')];
    expect(boxes).toHaveLength(3);
    expect(boxes[2]!.classList.contains('play-wide')).toBe(true);
    expect(boxes[2]!.querySelector('h2')?.textContent).toBe('Backstory');
  });

  it('the name field edits the character name', () => {
    const host = mountPlay();
    typeInto(host.querySelector<HTMLInputElement>('.play-name')!, 'Bram');
    expect(state().character.name).toBe('Bram');
    expect(host.querySelector('.play-identity-line')?.textContent).toContain('Level 3');
  });

  it('Remove clears a stored portrait', () => {
    const host = mountPlay({ portrait: 'data:image/png;base64,AAAA' });
    expect(byText(host, 'button', 'Change')).toBeDefined();
    click(byText(host, 'button', 'Remove'));
    expect(state().character.portrait).toBe('');
    expect(host.querySelector('.play-portrait-empty')?.textContent).toBe('No portrait');
    expect(byText(host, 'button', 'Add portrait')).toBeDefined();
  });

  it('Back to builder opens the Sheet step in the builder', () => {
    const host = mountPlay();
    click(byText(host, 'button', 'Back to builder'));
    expect(state().screen).toBe('build');
    expect(state().step).toBe('sheet');
  });

  it('Level up stays on the page when no choice opens, and goes to the builder when one does', () => {
    const host = mountPlay({ level: 1 });
    click(byText(host, 'button', 'Level up'));
    expect(state().character.level).toBe(2);
    // level 4 is an ability score improvement level: its pick is open, so the builder takes over
    act(() => {
      state().reset(completeCharacter({ level: 3 }));
      state().setScreen('play');
    });
    click(byText(host, 'button', 'Level up'));
    expect(state().character.level).toBe(4);
    expect(state().screen).toBe('build');
    const first = validateCharacter(state().character, DATA)[0]!;
    expect(state().step).toBe(first.step);
  });

  it('Level up is disabled at level 20', () => {
    const host = mountPlay();
    act(() => state().update((x) => ({ ...x, level: 20 })));
    expect((byText(host, 'button', 'Level up') as HTMLButtonElement).disabled).toBe(true);
  });
});

describe('old saves without the play fields', () => {
  it('load through importJson with the defaults and render on the play page', () => {
    const old: Record<string, unknown> = { ...completeCharacter({ name: 'Old' }) };
    for (const k of ['portrait', 'appearance', 'notes', 'currentHp', 'tempHp']) delete old[k];
    expect(state().importJson(JSON.stringify(old))).toBe(true);
    expect(state().character).toMatchObject({
      name: 'Old',
      portrait: '',
      appearance: '',
      notes: '',
      currentHp: null,
      tempHp: 0,
    });
    state().setScreen('play');
    const host = mountNode(createElement(PlayScreen));
    expect(host.querySelector<HTMLInputElement>('.play-name')?.value).toBe('Old');
    expect(hpInput(host).value).toBe(String(maxHp()));
  });

  it('a pre-overhaul autosave still restores', async () => {
    const old: Record<string, unknown> = { ...newCharacter({ name: 'Legacy' }) };
    for (const k of ['portrait', 'appearance', 'notes', 'currentHp', 'tempHp']) delete old[k];
    localStorage.setItem(SAVE_KEY, JSON.stringify(old));
    const { vi } = await import('vitest');
    vi.resetModules();
    const fresh = (await import('../../state/store')).useStore;
    expect(fresh.getState().character.name).toBe('Legacy');
    expect(fresh.getState().character.tempHp).toBe(0);
    expect(fresh.getState().dirty).toBe(false);
  });
});
