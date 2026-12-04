// @vitest-environment jsdom
// The app shell state: screen routing, the dirty flag, locked steps, resume() and the Feats & ASI step's visibility.
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { newCharacter } from '../core/character/character';
import { completeCharacter } from '../testing/fixtures';
import { loadGameData } from '../data';
import { STEP_ORDER, completedSteps, visibleSteps } from './steps';

const D = loadGameData();

async function freshStore() {
  vi.resetModules();
  return (await import('./store')).useStore;
}

beforeEach(() => {
  localStorage.clear();
  location.hash = '';
});

describe('screen routing', () => {
  it('opens on the menu and moves between menu, build and play', async () => {
    const s = await freshStore();
    expect(s.getState().screen).toBe('menu');
    for (const screen of ['build', 'play', 'menu'] as const) {
      s.getState().setScreen(screen);
      expect(s.getState().screen).toBe(screen);
    }
  });

  it('a dev URL hash opens the named screen', async () => {
    location.hash = '#screen=play';
    expect((await freshStore()).getState().screen).toBe('play');
    location.hash = '#step=race';
    const s = await freshStore();
    expect(s.getState().screen).toBe('build');
    expect(s.getState().step).toBe('race');
  });

  it('resume goes to play (sheet step) for a complete character', async () => {
    const s = await freshStore();
    s.getState().reset(completeCharacter());
    s.getState().resume();
    expect(s.getState().screen).toBe('play');
    expect(s.getState().step).toBe('sheet');
  });

  it('resume goes to the builder at the step of the first open choice', async () => {
    const s = await freshStore();
    s.getState().reset({ ...completeCharacter(), classSkills: [] });
    s.getState().resume();
    expect(s.getState().screen).toBe('build');
    expect(s.getState().step).toBe('skills');
  });
});

describe('dirty flag lifecycle', () => {
  it('is set by edits, cleared by markSaved, reset and a successful load', async () => {
    const s = await freshStore();
    expect(s.getState().dirty).toBe(false);
    s.getState().update((x) => ({ ...x, name: 'Lio' }));
    expect(s.getState().dirty).toBe(true);
    s.getState().markSaved();
    expect(s.getState().dirty).toBe(false);
    s.getState().update((x) => ({ ...x, level: 2 }));
    s.getState().reset();
    expect(s.getState().dirty).toBe(false);
    s.getState().update((x) => ({ ...x, name: 'B' }));
    expect(s.getState().importJson(JSON.stringify(newCharacter({ name: 'Loaded' })))).toBe(true);
    expect(s.getState().dirty).toBe(false);
    expect(s.getState().character.name).toBe('Loaded');
  });

  it('a failed load keeps the character and the dirty flag', async () => {
    const s = await freshStore();
    s.getState().update((x) => ({ ...x, name: 'Keep' }));
    expect(s.getState().importJson('not json')).toBe(false);
    expect(s.getState().character.name).toBe('Keep');
    expect(s.getState().dirty).toBe(true);
  });

  it('level up and chakra reset also count as unsaved changes', async () => {
    const s = await freshStore();
    s.getState().levelUp();
    expect(s.getState().dirty).toBe(true);
    s.getState().markSaved();
    s.getState().resetChakra();
    expect(s.getState().dirty).toBe(true);
  });
});

describe('locked steps', () => {
  it('lockStep adds a step once and keeps order', async () => {
    const s = await freshStore();
    s.getState().reset();
    s.getState().lockStep('basics');
    s.getState().lockStep('race');
    s.getState().lockStep('basics');
    expect(s.getState().lockedSteps).toEqual(['basics', 'race']);
  });

  it('reset locks the steps a loaded complete character has passed', async () => {
    const s = await freshStore();
    s.getState().reset(completeCharacter());
    expect(s.getState().lockedSteps).toEqual(visibleSteps(completeCharacter(), D));
  });

  it('reset locks only the steps before the first open choice', async () => {
    const s = await freshStore();
    const c = { ...completeCharacter(), classSkills: [] };
    s.getState().reset(c);
    expect(s.getState().lockedSteps).toEqual(completedSteps(c, D));
    expect(s.getState().lockedSteps).toEqual(['basics', 'race', 'affinity', 'stats', 'background']);
  });

  it('the steps present at start follow the autosaved character', async () => {
    const first = await freshStore();
    first.getState().reset(completeCharacter());
    const again = await freshStore();
    expect(again.getState().lockedSteps.length).toBeGreaterThan(5);
  });
});

describe('visibleSteps', () => {
  it('lists Feats & ASI only with a race feat pick or an ASI level', () => {
    const none = newCharacter({ level: 3, raceId: 'dwarf-hill--phb' });
    expect(visibleSteps(none, D)).toEqual(STEP_ORDER.filter((x) => x !== 'feats'));
    expect(visibleSteps({ ...none, level: 4 }, D)).toContain('feats');
    expect(visibleSteps({ ...none, level: 1, raceId: 'human-variant--phb' }, D)).toContain('feats');
  });
});

describe('resetChakra', () => {
  it('is a no-op on the tree beyond the start node and clears the fx', async () => {
    const s = await freshStore();
    s.getState().reset(newCharacter({ level: 8, taken: ['start', 'inner-r1-00'] }));
    s.setState({ fx: { id: 'x', kind: 'take', n: 1 } as never });
    s.getState().resetChakra();
    expect(s.getState().fx).toBeNull();
    expect(s.getState().character.taken).toEqual(['start']);
    expect(s.getState().message).toContain('1 node returned');
  });
});
