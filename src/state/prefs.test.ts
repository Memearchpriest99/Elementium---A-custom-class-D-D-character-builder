// App preferences (localStorage, never in the character): the "Show explanations" switch and the sections opened by hand.
import { describe, expect, it } from 'vitest';
import { SAVE_KEY } from './autosave';
import { LEGACY_KEY, PREFS_KEY, savePrefs, withExplain, setKindOpen, startPrefs } from './prefs';

/** An in-memory Storage: enough of the interface for these tests. */
function memory(seed: Record<string, string> = {}): Storage & { data: Map<string, string> } {
  const data = new Map(Object.entries(seed));
  return {
    data,
    get length() {
      return data.size;
    },
    clear: () => data.clear(),
    key: (i: number) => [...data.keys()][i] ?? null,
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, String(v)),
    removeItem: (k: string) => void data.delete(k),
  } as Storage & { data: Map<string, string> };
}

const SAVED = JSON.stringify({ name: 'Kai' });

describe('startPrefs', () => {
  it('turns the switch on the first time the app opens with no saved character', () => {
    const s = memory();
    const p = startPrefs(s);
    expect(p).toEqual({ explain: true, opened: [], introDone: true });
    expect(JSON.parse(s.data.get(PREFS_KEY)!)).toMatchObject({ explain: true, introDone: true });
  });

  it('leaves the switch off when a character is already saved', () => {
    const s = memory({ [SAVE_KEY]: SAVED });
    expect(startPrefs(s)).toEqual({ explain: false, opened: [], introDone: false });
  });

  it('counts the legacy save key as a saved character', () => {
    const s = memory({ [LEGACY_KEY]: SAVED });
    expect(startPrefs(s).explain).toBe(false);
  });

  it('turns the switch on at a later launch with no save if the intro has not happened yet', () => {
    const s = memory({ [SAVE_KEY]: SAVED });
    startPrefs(s);
    s.removeItem(SAVE_KEY);
    expect(startPrefs(s).explain).toBe(true);
  });

  it('keeps the stored switch value once the intro has happened', () => {
    const s = memory({
      [PREFS_KEY]: JSON.stringify({ explain: false, opened: [], introDone: true }),
    });
    expect(startPrefs(s).explain).toBe(false);
  });

  it('restores the sections opened by hand', () => {
    const s = memory({
      [PREFS_KEY]: JSON.stringify({ explain: false, opened: ['weaver-mix'], introDone: true }),
    });
    expect(startPrefs(s).opened).toEqual(['weaver-mix']);
  });

  it('falls back to the defaults on unreadable preferences or storage that throws', () => {
    expect(startPrefs(memory({ [PREFS_KEY]: '{not json' })).opened).toEqual([]);
    const broken = {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('blocked');
      },
    } as unknown as Storage;
    expect(() => startPrefs(broken)).not.toThrow();
    expect(() => savePrefs(startPrefs(broken), broken)).not.toThrow();
  });

  it('starts with the defaults when there is no storage at all', () => {
    expect(startPrefs(null)).toEqual({ explain: true, opened: [], introDone: true });
  });
});

describe('setKindOpen', () => {
  const base = { explain: false, opened: [], introDone: true };

  it('remembers the kind (not the entry) once it is opened by hand', () => {
    const p = setKindOpen(base, 'weaver-mix', true);
    expect(p.opened).toEqual(['weaver-mix']);
    expect(setKindOpen(p, 'weaver-mix', true)).toBe(p);
  });

  it('forgets a kind that is closed again', () => {
    const p = setKindOpen({ ...base, opened: ['chi', 'weaver-mix'] }, 'chi', false);
    expect(p.opened).toEqual(['weaver-mix']);
  });

  it('keeps the switch and the intro flag unchanged', () => {
    const p = setKindOpen({ ...base, explain: true }, 'chi', true);
    expect(p.explain).toBe(true);
    expect(p.introDone).toBe(true);
  });
});

describe('setExplain and savePrefs', () => {
  it('switches explanations on and off without touching the remembered sections', () => {
    const p = withExplain({ explain: false, opened: ['chi'], introDone: true }, true);
    expect(p).toEqual({ explain: true, opened: ['chi'], introDone: true });
    expect(withExplain(p, false).explain).toBe(false);
  });

  it('writes the preferences and reads them back', () => {
    const s = memory({ [SAVE_KEY]: SAVED });
    const p = setKindOpen(withExplain(startPrefs(s), true), 'chi', true);
    savePrefs(p, s);
    expect(startPrefs(s)).toEqual(p);
  });
});
