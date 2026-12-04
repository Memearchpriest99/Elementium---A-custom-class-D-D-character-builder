// @vitest-environment jsdom
// Every way a character enters the store must leave a legal character (GLOSSARY.md): no stale choice survives.
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { newCharacter, type Character } from '../core/character/character';
import { loadGameData } from '../data';
import { SAVE_KEY } from './autosave';

/** A Master still holding a Spirit's choices: what the Calling dropdown used to leave behind. */
const staleMaster = (): Character =>
  newCharacter({
    calling: 'master',
    el1: 'fire',
    mainElement: 'fire',
    level: 15,
    spiritPicks: ['light', 'light', 'light'],
    spiritTurning: 'dawn',
    spiritMix: 'lotus',
    spiritTaste: 'fire',
  });

const spiritFields = (c: Character) => ({
  spiritPicks: c.spiritPicks,
  spiritTurning: c.spiritTurning,
  spiritMix: c.spiritMix,
  spiritTaste: c.spiritTaste,
});
const NONE = { spiritPicks: [], spiritTurning: null, spiritMix: null, spiritTaste: null };

async function freshStore() {
  vi.resetModules();
  return (await import('./store')).useStore;
}

beforeEach(() => {
  localStorage.clear();
  location.hash = '';
});

describe('file path', () => {
  it('is remembered, and cleared when a character is reset or loaded', async () => {
    const store = await freshStore();
    store.getState().setFilePath('C:\\x\\Aang.json');
    expect(store.getState().filePath).toBe('C:\\x\\Aang.json');
    store.getState().reset();
    expect(store.getState().filePath).toBeNull();
  });
});

describe('store paths keep the character legal', () => {
  it('update: switching a Spirit to Master clears its Spirit choices and says so', async () => {
    const store = await freshStore();
    store.getState().reset(
      newCharacter({
        calling: 'spirit',
        level: 15,
        spiritPicks: ['light', 'light', 'light'],
        spiritTurning: 'dawn',
      }),
    );
    store.getState().update((x) => ({ ...x, calling: 'master' }));
    expect(spiritFields(store.getState().character)).toEqual(NONE);
    expect(store.getState().message).toContain('Spirit choices');
  });

  it('update: changing a level-10 Master’s sub-element clears its Rite and Imprint and names the Rite', async () => {
    const store = await freshStore();
    const subs = loadGameData().calling.elements.fire!.subElements;
    store.getState().reset(
      newCharacter({
        calling: 'master',
        el1: 'fire',
        mainElement: 'fire',
        level: 10,
        subElement: subs[0]!.id,
        riteSubElement: subs[0]!.id,
        imprint: subs[0]!.imprints[0]!.id,
      }),
    );
    store.getState().update((x) => ({ ...x, level: 11 }));
    expect(store.getState().character.riteSubElement).toBe(subs[0]!.id);
    store.getState().update((x) => ({ ...x, subElement: subs[1]!.id }));
    expect(store.getState().character).toMatchObject({ riteSubElement: null, imprint: null });
    expect(store.getState().message).toContain('Rite');
  });

  it('reset: a stale character is made legal', async () => {
    const store = await freshStore();
    store.getState().reset(staleMaster());
    expect(spiritFields(store.getState().character)).toEqual(NONE);
  });

  it('importJson: a stale file is made legal', async () => {
    const store = await freshStore();
    expect(store.getState().importJson(JSON.stringify(staleMaster()))).toBe(true);
    expect(spiritFields(store.getState().character)).toEqual(NONE);
  });

  it('restore: a stale autosave is made legal', async () => {
    localStorage.setItem(SAVE_KEY, JSON.stringify(staleMaster()));
    const store = await freshStore();
    expect(store.getState().character.calling).toBe('master');
    expect(spiritFields(store.getState().character)).toEqual(NONE);
  });

  it('a pick made in a later slot first survives a restart (the autosave used to become unreadable)', async () => {
    const store = await freshStore();
    store.getState().reset(newCharacter({ raceId: 'half-elf--phb', backgroundId: 'acolyte--phb' }));
    store.getState().update((x) => {
      const racePicks = x.racePicks.slice();
      racePicks[1] = 'str'; // the second dropdown, chosen first
      const languages = x.languages.slice();
      languages[2] = 'orc';
      return { ...x, racePicks, languages };
    });
    const restarted = await freshStore();
    expect(restarted.getState().message).toBeNull();
    expect(restarted.getState().character).toMatchObject({
      raceId: 'half-elf--phb',
      racePicks: [null, 'str'],
      languages: [null, null, 'orc'],
    });
  });

  it('restore (dev #char=): a stale character in the URL is made legal', async () => {
    location.hash = `#char=${encodeURIComponent(JSON.stringify(staleMaster()))}`;
    const store = await freshStore();
    expect(store.getState().character.calling).toBe('master');
    expect(spiritFields(store.getState().character)).toEqual(NONE);
  });
});

describe('shell state: screen, dirty and locked steps', () => {
  it('starts on the main menu and tracks unsaved changes', async () => {
    const store = await freshStore();
    expect(store.getState().screen).toBe('menu');
    expect(store.getState().dirty).toBe(false);
    store.getState().update((x) => ({ ...x, name: 'Lio' }));
    expect(store.getState().dirty).toBe(true);
    store.getState().markSaved();
    expect(store.getState().dirty).toBe(false);
  });

  it('reset clears dirty and the locked steps', async () => {
    const store = await freshStore();
    store.getState().update((x) => ({ ...x, name: 'Lio' }));
    store.getState().lockStep('basics');
    store.getState().reset();
    expect(store.getState().dirty).toBe(false);
    expect(store.getState().lockedSteps).toEqual([]);
  });

  it('lockStep records each step once, and setScreen switches screens', async () => {
    const store = await freshStore();
    store.getState().lockStep('basics');
    store.getState().lockStep('basics');
    expect(store.getState().lockedSteps).toEqual(['basics']);
    store.getState().setScreen('build');
    expect(store.getState().screen).toBe('build');
  });
});

describe('resume', () => {
  it('opens the builder at the first step with an open choice', async () => {
    const store = await freshStore();
    store.getState().reset(newCharacter());
    store.getState().resume();
    expect(store.getState().screen).toBe('build');
    expect(store.getState().step).toBe('basics');
  });
});

describe('resetChakra', () => {
  it('returns every taken node except the free start node, and says so', async () => {
    const store = await freshStore();
    store.getState().reset(
      newCharacter({
        level: 8,
        taken: ['start', 'inner-r1-00', 'inner-r2-00', 'inner-r3-00'],
      }),
    );
    store.getState().resetChakra();
    expect(store.getState().character.taken).toEqual(['start']);
    expect(store.getState().dirty).toBe(true);
    expect(store.getState().message).toContain('3 nodes returned');
  });

  it('with only the start node taken, changes nothing and says there is nothing to reset', async () => {
    const store = await freshStore();
    store.getState().reset(newCharacter({ level: 4 }));
    store.getState().resetChakra();
    expect(store.getState().character.taken).toEqual(['start']);
    expect(store.getState().message).toContain('Nothing to reset');
  });
});
