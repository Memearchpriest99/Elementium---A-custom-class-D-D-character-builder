// @vitest-environment jsdom
// The wizard shell: Next is blocked by the step's issues, locks the step and advances after the lock-in delay (at once
// with reduced motion, once on a double click), the progress bar only visits finished steps, and the last step finishes.
import { act, createElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { newCharacter, type Character } from '../../core/character/character';
import { useStore, type StepId } from '../../state/store';
import { completeCharacter, mountNode, unmountAll } from '../../testing/fixtures';
import { Builder } from './Builder';

const next = (host: HTMLElement) =>
  host.querySelector<HTMLButtonElement>('.step-next button.primary')!;
const clickNext = (host: HTMLElement) =>
  act(() => {
    next(host).click();
  });
const progress = (host: HTMLElement) => [
  ...host.querySelectorAll<HTMLButtonElement>('.progress-step'),
];
const state = () => useStore.getState();
const tick = (ms: number) =>
  act(() => {
    vi.advanceTimersByTime(ms);
  });

function reduceMotion(on: boolean) {
  vi.stubGlobal(
    'matchMedia',
    (q: string) => ({ matches: on && q.includes('reduce'), media: q }) as MediaQueryList,
  );
}

/** Puts the wizard at `step` with character `c` (reset locks the steps a complete character has passed). */
function startAt(step: StepId, c: Character = newCharacter()) {
  state().reset(c);
  state().setScreen('build');
  state().setStep(step);
}

beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers();
  reduceMotion(false);
});
afterEach(() => {
  unmountAll();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('page scroll position', () => {
  let spy: ReturnType<typeof vi.fn>;
  const lastTop = () => spy.mock.calls.at(-1)?.[1];
  beforeEach(() => {
    spy = vi.fn();
    vi.stubGlobal('scrollTo', spy);
    Object.defineProperty(document.documentElement, 'scrollHeight', {
      value: 900,
      configurable: true,
    });
  });
  it('opens a new page at the top', () => {
    startAt('basics');
    mountNode(createElement(Builder));
    act(() => state().setStep('race'));
    expect(lastTop()).toBe(0);
  });
  it('opens a visited page with no choices left at the bottom, and an unfilled one at the top', () => {
    const c = completeCharacter();
    startAt('basics', c);
    mountNode(createElement(Builder));
    act(() => state().setStep('equipment'));
    expect(lastTop()).toBe(900);
    state().reset(newCharacter());
    act(() => state().setStep('basics'));
    act(() => state().setStep('race'));
    expect(lastTop()).toBe(0);
  });
});

describe('sub-page scroll position', () => {
  it('returns the page to the top when the Calling pager or the Race sub-page changes', () => {
    const spy = vi.fn();
    vi.stubGlobal('scrollTo', spy);
    const c = { ...newCharacter(), level: 3 };
    startAt('affinity', c);
    const host = mountNode(createElement(Builder));
    spy.mockClear();
    act(() => {
      host
        .querySelector<HTMLButtonElement>('.calling-pager-nav button:not([disabled]):last-child')!
        .click();
    });
    expect(spy).toHaveBeenLastCalledWith(0, 0);
    act(() => startAt('race'));
    spy.mockClear();
    const card = host.querySelector<HTMLButtonElement>('.race-grid button')!;
    act(() => card.click());
    expect(spy).toHaveBeenLastCalledWith(0, 0);
  });
});

describe('Calling art region', () => {
  it('sits behind the whole step body, in a frame between the step bar and the footer, not inside the scrolling body', () => {
    startAt('affinity', { ...newCharacter(), calling: 'weaver' });
    const host = mountNode(createElement(Builder));
    const frame = host.querySelector('.body-frame')!;
    const art = frame.querySelector(':scope > svg.calling-art')!;
    expect(art.getAttribute('data-calling')).toBe('weaver');
    expect(frame.querySelector(':scope > section.body')).not.toBeNull();
    expect(host.querySelector('section.body svg.calling-art')).toBeNull();
    expect(frame.previousElementSibling?.matches('nav.progress')).toBe(true);
    act(() => startAt('race'));
    expect(host.querySelector('svg.calling-art')).toBeNull();
  });
});

describe('Back', () => {
  it('sits left of Next, has icons on both, goes to the previous step and is disabled on the first', () => {
    startAt('basics');
    const host = mountNode(createElement(Builder));
    const bar = host.querySelector('.step-next')!;
    const back = bar.querySelector<HTMLButtonElement>('button.step-back')!;
    expect(back.disabled).toBe(true);
    expect(back.querySelector('svg')).toBeTruthy();
    expect(next(host).querySelector('svg')).toBeTruthy();
    expect(bar.firstElementChild).toBe(back);
    expect(bar.lastElementChild).toBe(next(host));
    act(() => state().setStep('race'));
    expect(back.disabled).toBe(false);
    act(() => back.click());
    expect(state().step).toBe('basics');
  });
});

describe('floating Back and Next', () => {
  it('float over the page: sticky to the bottom, no bar border or background, clicks pass through the gap', async () => {
    const { readFileSync } = await import('node:fs');
    const css = readFileSync('src/ui/shell.css', 'utf8');
    const rule = css.match(/\n\.step-next \{([^}]*)\}/)![1]!;
    expect(rule).toMatch(/position:\s*sticky/);
    expect(rule).toMatch(/bottom:\s*0/);
    expect(rule).toMatch(/pointer-events:\s*none/);
    expect(rule).not.toMatch(/border|background/);
    expect(css).toMatch(/\.step-next button\s*\{[^}]*pointer-events:\s*auto/);
  });
  it('the Sheet step shows Finish character in Next place', () => {
    startAt('sheet');
    const host = mountNode(createElement(Builder));
    expect(host.querySelector('.step-next')!.lastElementChild!.textContent).toContain(
      'Finish character',
    );
  });
});

describe('Next', () => {
  it('is disabled while the step has issues, and says how many are left', () => {
    startAt('basics');
    const host = mountNode(createElement(Builder));
    expect(next(host).disabled).toBe(true);
    expect(next(host).title).toBe('1 choice still to make on this step');
    expect(host.querySelector('.issues')).not.toBeNull();
    clickNext(host);
    tick(2000);
    expect(state().step).toBe('basics');
    expect(state().lockedSteps).toEqual([]);
  });

  it('enables once the step is complete, then locks the step and advances after the delay', () => {
    startAt('basics');
    const host = mountNode(createElement(Builder));
    act(() => state().update((x) => ({ ...x, name: 'Aria' })));
    expect(next(host).disabled).toBe(false);
    clickNext(host);
    // locked at once, still on the step while the lock-in plays
    expect(state().lockedSteps).toContain('basics');
    expect(state().step).toBe('basics');
    expect(next(host).disabled).toBe(true);
    expect(host.querySelector('section.body')?.classList.contains('lock-in')).toBe(true);
    tick(899);
    expect(state().step).toBe('basics');
    tick(1);
    expect(state().step).toBe('race');
    expect(next(host).disabled).toBe(true); // race has open choices
  });

  it('a double click advances only one step', () => {
    startAt('basics', newCharacter({ name: 'Aria' }));
    const host = mountNode(createElement(Builder));
    clickNext(host);
    clickNext(host);
    tick(5000);
    expect(state().step).toBe('race');
  });

  it('advances at once when the user prefers reduced motion', () => {
    reduceMotion(true);
    startAt('basics', newCharacter({ name: 'Aria' }));
    const host = mountNode(createElement(Builder));
    clickNext(host);
    expect(state().step).toBe('race');
    expect(state().lockedSteps).toContain('basics');
  });

  it('does not advance if the player jumped to another step during the lock-in', () => {
    startAt('basics', newCharacter({ name: 'Aria' }));
    const host = mountNode(createElement(Builder));
    clickNext(host);
    act(() => state().setStep('race'));
    tick(2000);
    expect(state().step).toBe('race');
  });

  it('drops the pending advance when the builder unmounts', () => {
    startAt('basics', newCharacter({ name: 'Aria' }));
    const host = mountNode(createElement(Builder));
    clickNext(host);
    unmountAll();
    expect(host.isConnected).toBe(false);
    tick(2000);
    expect(state().step).toBe('basics');
  });
});

describe('progress bar', () => {
  it('lets the player visit the current and finished steps only', () => {
    startAt('skills', completeCharacter());
    const host = mountNode(createElement(Builder));
    const byLabel = (l: string) => progress(host).find((b) => b.textContent?.includes(l))!;
    expect(byLabel('Basics').disabled).toBe(false);
    expect(byLabel('Basics').classList.contains('done')).toBe(true);
    expect(byLabel('Proficiencies').getAttribute('aria-current')).toBe('step');
    expect(byLabel('Race').title).toBe('Race');
  });

  it('blocks steps that come after the first unfinished one', () => {
    startAt('basics', newCharacter({ name: 'Aria' }));
    const host = mountNode(createElement(Builder));
    const later = progress(host).find((b) => b.textContent?.includes('Stats'))!;
    expect(later.disabled).toBe(true);
    expect(later.title).toContain('finish the earlier steps first');
  });

  it('clicking a finished step goes back to it, and the badge counts its open choices', () => {
    startAt('skills', completeCharacter());
    const host = mountNode(createElement(Builder));
    act(() => progress(host)[0]!.click());
    expect(state().step).toBe('basics');

    act(() => state().update((x) => ({ ...x, classSkills: [] })));
    const skills = progress(host).find((b) => b.textContent?.includes('Proficiencies'))!;
    expect(skills.querySelector('i')?.textContent).toBe('1');
  });

  it('hides Feats & ASI until it applies', () => {
    startAt('basics', newCharacter({ level: 1, raceId: 'dwarf-hill--phb' }));
    const host = mountNode(createElement(Builder));
    const labels = () => progress(host).map((b) => b.querySelector('.label')?.textContent);
    expect(labels()).not.toContain('Feats & ASI');
    act(() => state().update((x) => ({ ...x, level: 4 })));
    expect(labels()).toContain('Feats & ASI');
  });
});

describe('last step', () => {
  it('shows Finish, blocked while any step has issues', () => {
    startAt('sheet', { ...completeCharacter(), classSkills: [] });
    const host = mountNode(createElement(Builder));
    expect(next(host).textContent).toBe('Finish character');
    expect(next(host).disabled).toBe(true);
    expect(next(host).title).toBe('1 choice still to make');
  });

  it('Finish locks the step and goes to the play screen once everything is chosen', () => {
    startAt('sheet', completeCharacter());
    const host = mountNode(createElement(Builder));
    expect(host.querySelector('footer .ok')?.textContent).toBe('Character complete');
    expect(next(host).disabled).toBe(false);
    clickNext(host);
    expect(state().screen).toBe('build');
    tick(900);
    expect(state().screen).toBe('play');
    expect(state().lockedSteps).toContain('sheet');
  });

  it('Finish goes to play at once with reduced motion', () => {
    reduceMotion(true);
    startAt('sheet', completeCharacter());
    const host = mountNode(createElement(Builder));
    clickNext(host);
    expect(state().screen).toBe('play');
  });
});
