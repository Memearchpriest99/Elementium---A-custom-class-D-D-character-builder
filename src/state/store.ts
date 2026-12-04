import { LEGACY_KEY, SAVE_KEY, persist } from './autosave';
import { create } from 'zustand';
import { buildTree } from '../core/buildTree';
import { loadGameData } from '../data';
import { pool, spentOf, whyNot, whyNotRemove } from '../core/rules';
import {
  loadCharacter,
  newCharacter,
  treeStateOf,
  type Character,
} from '../core/character/character';
import { makeLegal, type Cleared } from '../core/character/legal';
import { validateCharacter } from '../core/character/validate';
import { completedSteps } from './steps';

export const TREE = buildTree();
export const DATA = loadGameData();
/** Every character the store keeps passes through here (GLOSSARY.md: legal character). */
const legal = (c: Character) => makeLegal(c, TREE, DATA);

/** The status line for what makeLegal removed, or null when nothing was. */
function clearedMessage({ nodes, choices }: Cleared): string | null {
  const parts = [
    ...(choices.length ? [`${choices.join(', ')} cleared`] : []),
    ...(nodes.length ? [`${nodes.length} tree node${nodes.length > 1 ? 's' : ''} removed`] : []),
  ];
  return parts.length ? `${parts.join('; ')} (no longer legal)` : null;
}

export type StepId =
  | 'basics'
  | 'race'
  | 'affinity'
  | 'stats'
  | 'background'
  | 'skills'
  | 'equipment'
  | 'feats'
  | 'tree'
  | 'sheet';

/** The top-level screens: the opening menu, the character builder, and the play screen of a finished character. */
export type Screen = 'menu' | 'build' | 'play';

export interface Fx {
  id: string;
  kind: 'take' | 'remove' | 'refuse';
  n: number;
}

interface Store {
  character: Character;
  fx: Fx | null;
  screen: Screen;
  setScreen: (s: Screen) => void;
  /** Open the current character: the play screen when it is complete, else the builder at its first open choice. */
  resume: () => void;
  step: StepId;
  /** Steps finished with Next; the progress bar lets the user revisit these. */
  lockedSteps: StepId[];
  lockStep: (s: StepId) => void;
  /** True after any change until the character is saved to a file, loaded or reset. */
  dirty: boolean;
  markSaved: () => void;
  /** The character's JSON file path from Save or Load (null for a new character or one never saved). */
  filePath: string | null;
  setFilePath: (p: string | null) => void;
  sources: string[] | null; // null = all sources
  message: string | null;
  /** Why the last autosave to localStorage failed, or null while autosave works (the footer shows a warning). */
  autosaveError: string | null;
  /** Apply a change to the character, then re-validate level/affinity/tree consequences. */
  update: (fn: (c: Character) => Character) => void;
  setStep: (s: StepId) => void;
  setSources: (s: string[] | null) => void;
  toggleNode: (id: string) => void;
  levelUp: () => void;
  /** Return every taken node except the free start node, then re-validate through `update`. */
  resetChakra: () => void;
  reset: (c?: Character) => void;
  notify: (m: string | null) => void;
  importJson: (text: string) => boolean;
  exportJson: () => string;
}

/** The store update after an autosave: tell the user once when autosave starts failing, and clear the warning when it works again. */
function autosaveState(error: string | null, before: string | null) {
  if (!error) return { autosaveError: null };
  return before
    ? { autosaveError: error }
    : {
        autosaveError: error,
        message: `Autosave failed: ${error}. Use Save file to keep this character.`,
      };
}
/** Dev-only: `#demo` loads a sample character and `#step=race` opens a step (used for screenshots). */
const DEMO = newCharacter({
  name: 'Aria',
  level: 8,
  calling: 'weaver',
  el1: 'fire',
  elementPicks: ['el1', 'el2', 'main'],
  el2: 'earth',
  mainElement: 'fire',
  raceId: 'human-variant--phb',
  racePicks: ['cha', 'con'],
  raceSkills: ['stealth'],
  raceFeats: [{ featId: 'resilient--phb', abilityPicks: ['dex'] }],
  baseScores: { str: 8, dex: 14, con: 14, int: 8, wis: 10, cha: 15 },
  backgroundId: 'acolyte--phb',
  classSkills: ['persuasion', 'athletics'],
  saveChoice: 'int',
  equipment: [0, 1, 0, 2],
  languages: ['dwarvish', 'giant', 'orc'],
  hpRolls: [6, 3, 8, 5, 7, 2, 4],
  asi: { '4': { kind: 'asi', picks: ['cha', 'cha'] } },
  weaverDeepening: ['fire-off', 'earth-def'],
  taken: ['start', 'inner-r1-00', 'inner-r2-00', 'inner-r3-00'],
});
function restore(): Character {
  if (import.meta.env.DEV && location.hash.includes('demo')) return DEMO;
  // Dev-only: `#char=<url-encoded JSON>` loads that character (for reproducing bugs in screenshots)
  const custom = import.meta.env.DEV ? /char=([^&]+)/.exec(location.hash)?.[1] : undefined;
  if (custom) {
    const c = loadCharacter(JSON.parse(decodeURIComponent(custom)));
    if (c) return c;
  }
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(SAVE_KEY) ?? localStorage.getItem(LEGACY_KEY);
    const c = raw ? loadCharacter(JSON.parse(raw)) : null;
    if (c) return c;
  } catch {
    /* reported below */
  }
  // an autosave exists but cannot be read: say so instead of silently starting over
  if (raw) restoreError = 'The autosaved character could not be read, so a new one was started.';
  return newCharacter();
}
let restoreError: string | null = null;

/** Dev-only: `#screen=menu|build|play` opens that screen; the other dev hashes (#demo, #step=, #char=) open the builder. */
function startScreen(): Screen {
  if (!import.meta.env.DEV) return 'menu';
  const named = /screen=(menu|build|play)/.exec(location.hash)?.[1] as Screen | undefined;
  return named ?? (/demo|step=|char=/.test(location.hash) ? 'build' : 'menu');
}
const START = legal(restore()).character;

export const useStore = create<Store>((set, get) => ({
  character: START,
  fx: null,
  screen: startScreen(),
  setScreen: (screen) => set({ screen }),
  resume: () => {
    const first = validateCharacter(get().character, DATA)[0];
    set(first ? { screen: 'build', step: first.step } : { screen: 'play', step: 'sheet' });
  },
  step: ((import.meta.env.DEV && /step=(\w+)/.exec(location.hash)?.[1]) || 'basics') as StepId,
  lockedSteps: completedSteps(START, DATA),
  lockStep: (s) =>
    set((st) => (st.lockedSteps.includes(s) ? {} : { lockedSteps: [...st.lockedSteps, s] })),
  dirty: false,
  markSaved: () => set({ dirty: false }),
  filePath: null,
  setFilePath: (filePath) => set({ filePath }),
  sources: null,
  message: restoreError,
  autosaveError: null,
  update: (fn) => {
    const { character, cleared } = legal(fn(get().character));
    const saveError = persist(character);
    set({ character, dirty: true, message: clearedMessage(cleared) ?? get().message });
    set(autosaveState(saveError, get().autosaveError));
  },
  setStep: (step) => set({ step }),
  setSources: (sources) => set({ sources }),
  notify: (message) => set({ message }),
  toggleNode: (id) => {
    const c = get().character,
      s = treeStateOf(c),
      n = TREE.byId.get(id);
    if (!n) return;
    if (c.taken.includes(id)) {
      const why = whyNotRemove(TREE, s, id);
      if (why) return set({ message: why, fx: { id, kind: 'refuse', n: Date.now() } });
      get().update((x) => ({ ...x, taken: x.taken.filter((t) => t !== id) }));
      set({ fx: { id, kind: 'remove', n: Date.now() } });
    } else {
      const why = whyNot(TREE, s, n, c.taken);
      if (why) return set({ message: why, fx: { id, kind: 'refuse', n: Date.now() } });
      get().update((x) => ({ ...x, taken: [...x.taken, id] }));
      set({ fx: { id, kind: 'take', n: Date.now() } });
    }
  },
  levelUp: () => {
    const c = get().character;
    if (c.level >= 20) return set({ message: 'Already level 20' });
    get().update((x) => ({ ...x, level: x.level + 1 }));
    const left = pool(treeStateOf(get().character)) - spentOf(get().character.taken);
    const issues = validateCharacter(get().character, DATA);
    set({
      message:
        `Level ${c.level + 1}. ${left} chakra point${left === 1 ? '' : 's'} unspent` +
        (issues.length ? `; ${issues.length} choice${issues.length > 1 ? 's' : ''} to make` : ''),
    });
  },
  resetChakra: () => {
    const removed = get().character.taken.filter((id) => id !== 'start').length;
    get().update((x) => ({ ...x, taken: x.taken.filter((id) => id === 'start') }));
    set({
      fx: null,
      message:
        removed > 0
          ? `Chakra reset: ${removed} node${removed === 1 ? '' : 's'} returned to the pool`
          : 'Nothing to reset: only the start node is taken',
    });
  },
  reset: (c) => {
    const next = legal(c ?? newCharacter()).character;
    const saveError = persist(next);
    set({
      character: next,
      step: 'basics',
      message: null,
      dirty: false,
      filePath: null,
      lockedSteps: completedSteps(next, DATA),
    });
    set(autosaveState(saveError, get().autosaveError));
  },
  importJson: (text) => {
    try {
      const c = loadCharacter(JSON.parse(text));
      if (!c) throw new Error('bad file');
      get().reset(c);
      return true;
    } catch {
      set({ message: 'Could not load that file' });
      return false;
    }
  },
  exportJson: () =>
    JSON.stringify({ ...get().character, savedAt: new Date().toISOString() }, null, 2),
}));
