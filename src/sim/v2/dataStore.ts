import type { Class5e, Spell5e } from '../../data/schemas';

/**
 * Browser-safe registry of the 5e snapshot the v2 engine reads (classes for slot tables, spells for casters).
 * The engine core never reads files: `data.ts` (Node only, sim and tests) registers a loader on import. A spell-free
 * evaluation (Elementium, `elementium/profile.ts`) never asks for data, so the app bundle needs neither loader nor JSON.
 */
export interface Data5e {
  classes: Map<string, Class5e>;
  spells: Map<string, Spell5e>;
}

let loader: (() => Data5e) | undefined;
let cache: Data5e | undefined;

/** Node-only data module calls this once; tests may call it with fixtures. */
export function registerData5e(l: () => Data5e): void {
  loader = l;
  cache = undefined;
}

function data(): Data5e {
  if (cache) return cache;
  if (!loader)
    throw new Error(
      'v2 5e data is not loaded: import "src/sim/v2/data" (Node) before evaluating a build that needs classes or spells',
    );
  return (cache = loader());
}

export const classes5e = (): Map<string, Class5e> => data().classes;
export const class5e = (name: string): Class5e => {
  const c = classes5e().get(name);
  if (!c) throw new Error(`unknown class "${name}"`);
  return c;
};
export const spells5e = (): Map<string, Spell5e> => data().spells;
/** Looks a spell up by name (case-insensitive); throws on an unknown name so a typo in a build spec fails loudly. */
export const spell5e = (name: string): Spell5e => {
  const s = spells5e().get(name.toLowerCase());
  if (!s) throw new Error(`unknown spell "${name}"`);
  return s;
};
