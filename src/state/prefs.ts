// App preferences in localStorage (never in the character or the PDF): the "Show explanations" switch, the sections
// the user opened by hand (per kind, e.g. "weaver-mix", never per entry) and whether the first-launch intro happened.
import { create } from 'zustand';
import { LEGACY_KEY, SAVE_KEY } from './autosave';

export const PREFS_KEY = 'elementium.prefs.v1';
export { LEGACY_KEY, SAVE_KEY };

export interface Prefs {
  /** "Show explanations": every builder section is open while this is on. */
  explain: boolean;
  /** Kinds of section the user opened by hand, remembered for the next visit. */
  opened: string[];
  /** Set once the app has opened with no saved character (which turns the switch on that first time). */
  introDone: boolean;
}

type Stored = Partial<Prefs>;

/** localStorage, or null where the browser blocks it (reads and writes then do nothing). */
export function defaultStorage(): Storage | null {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

function readStored(storage: Storage | null): Stored {
  try {
    const v: unknown = JSON.parse(storage?.getItem(PREFS_KEY) ?? 'null');
    return v && typeof v === 'object' ? (v as Stored) : {};
  } catch {
    return {};
  }
}

function hasSavedCharacter(storage: Storage | null): boolean {
  try {
    return (
      !!storage && (storage.getItem(SAVE_KEY) !== null || storage.getItem(LEGACY_KEY) !== null)
    );
  } catch {
    return false;
  }
}

/** Reads the preferences; on the first launch with no saved character, turns the switch on and records that the intro happened. */
export function startPrefs(storage: Storage | null = defaultStorage()): Prefs {
  const stored = readStored(storage);
  const introDone = stored.introDone === true;
  const firstNoSave = !introDone && !hasSavedCharacter(storage);
  const p: Prefs = {
    explain: firstNoSave ? true : stored.explain === true,
    opened: Array.isArray(stored.opened) ? stored.opened.filter((k) => typeof k === 'string') : [],
    introDone: introDone || firstNoSave,
  };
  if (firstNoSave) savePrefs(p, storage);
  return p;
}

/** Writes the preferences; storage that is full or blocked is harmless (the switch then lasts for this run only). */
export function savePrefs(p: Prefs, storage: Storage | null = defaultStorage()): void {
  try {
    storage?.setItem(PREFS_KEY, JSON.stringify(p));
  } catch {
    /* not kept: the in-memory preferences still apply */
  }
}

export function withExplain(p: Prefs, explain: boolean): Prefs {
  return p.explain === explain ? p : { ...p, explain };
}

export function setKindOpen(p: Prefs, kind: string, open: boolean): Prefs {
  const has = p.opened.includes(kind);
  if (has === open) return p;
  return { ...p, opened: open ? [...p.opened, kind] : p.opened.filter((k) => k !== kind) };
}

interface PrefsStore extends Prefs {
  setExplain: (explain: boolean) => void;
  setKindOpen: (kind: string, open: boolean) => void;
}

/** The app's preferences. Writes go to localStorage as they change. */
export const usePrefs = create<PrefsStore>()((set, get) => {
  const keep = (next: Prefs) => {
    savePrefs(next);
    set(next);
  };
  const current = (): Prefs => {
    const { explain, opened, introDone } = get();
    return { explain, opened, introDone };
  };
  return {
    ...startPrefs(),
    setExplain: (explain) => keep(withExplain(current(), explain)),
    setKindOpen: (kind, open) => keep(setKindOpen(current(), kind, open)),
  };
});
