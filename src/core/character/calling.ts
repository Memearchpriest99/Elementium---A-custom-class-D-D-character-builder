import type { Calling, Element } from '../config';
import type { Ability, ClassData } from '../../data/schemas';
import type { Character } from './character';
import type { GameData } from './derived';
import { master } from './callingMaster';
import { weaver } from './callingWeaver';
import { spiritCalling } from './callingSpirit';

/**
 * The Calling module's interface: what the rest of the app asks of a Calling. Each Calling (Master, Weaver, Spirit)
 * implements it once in its own file (`callingMaster.ts`, `callingWeaver.ts`, `callingSpirit.ts`). Callers never branch
 * on the Calling's name for anything the interface covers: they ask `implementationFor(calling)` for one Calling, or loop
 * over `CALLING_IMPLEMENTATIONS` for all of them (each implementation answers empty or unchanged for a character that is not its own).
 *
 * The members (`GameData` from `./derived`):
 *  - `clearStale(c, data): { character; cleared }`: clears this Calling's own stale choices, including its level gates;
 *    when the character has another Calling, clears all of this Calling's fields. `cleared` holds the group labels the
 *    legality step reports.
 *  - `openChoices(c, data): string[]`: this Calling's open choices as the builder and validator list them.
 *  - `entries(c, data): { heading; text }[]`: sheet and PDF entries in level order.
 *  - `resistanceOptions(c, data): string[]`: the damage types Elemental Resistance (L6) offers.
 *  - `otherResistances(c, data, type): string[]`: the further damage types One with the Element (L18) adds beyond `type`.
 *  - the Affinity members: `primaryElements`, `affinityLabel`, `mainElementNote`, `mainAbility`, `settleAffinity`, `damageTypes`,
 *    `secondaryElement`, `affinityIssue` and `affinityPickers` (the Affinity answers; each Calling answers them for its own Affinity).
 *    `affinityPickers` says which element pickers the Calling step shows (no name branches in the step).
 * Each file also exports that Calling's own queries for its part of the builder step (options, gates, the Spirit's Rank);
 * those are not on the interface. Tree rules (`rules.ts`) stay outside this module; the Affinity rules are on the interface, so callers never reach for a per-Calling branch.
 */
/** One sheet or PDF entry of a Calling. `rule` is the enumerated rules text id it shows, or null when it joins or derives its text. */
export interface CallingEntry {
  heading: string;
  text: string;
  rule: string | null;
}

/**
 * The element pickers the Calling step shows for a Calling's Affinity. `elements` is "none" (Spirit: `elementsNote` shows
 * in their place), "one" (Master) or "pair" (Weaver: first and second element). `mainElement` adds the
 * main-element picker; `blendNote` is the note Elemental Bending adds, or null.
 */
export interface AffinityPickers {
  elements: 'none' | 'one' | 'pair';
  elementsNote: string | null;
  mainElement: boolean;
  blendNote: string | null;
}

export interface CallingImpl {
  /** Display name: "Master", "Weaver" or "Spirit". */
  readonly name: string;
  /** The one-line summary the builder shows under the Calling select. */
  readonly description: string;
  /** This Calling's part of a class text: a labelled "Master: … Weaver: … Spirit: …" text, or a bracketed one. */
  clause(text: string): string;
  clearStale(c: Character, data: GameData): { character: Character; cleared: string[] };
  openChoices(c: Character, data: GameData): string[];
  entries(c: Character, data: GameData): CallingEntry[];
  resistanceOptions(c: Character, data: GameData): string[];
  otherResistances(c: Character, data: GameData, type: string): string[];
  /** The elements the Calling draws on (its primary elements, for the Ward and the class skills). */
  primaryElements(c: Character): Element[];
  /** The Affinity's element names for the sheet and the tree tooltip, e.g. "Fire", "Fire + Earth", "Light + Dark". */
  affinityLabel(c: Character): string;
  /** A note the Affinity line adds after the names, e.g. "main Fire" for a Weaver; null when the Calling adds none. */
  mainElementNote(c: Character): string | null;
  /** The main ability the Calling uses for its spellcasting and saves. */
  mainAbility(c: Character, cls: ClassData): Ability;
  /** Fixes the Affinity for this Calling: the elements, the secondary element and the main element. */
  settleAffinity(c: Character): Character;
  /** The damage types the Calling's elements carry (the Ward's set; Elemental Resistance offers its own list). */
  damageTypes(c: Character, data: GameData): string[];
  /** The Affinity's secondary element: a Weaver's pair element that is not the main one (derived, never chosen); null for the others. */
  secondaryElement(c: Character): Element | null;
  /** The element pickers the Calling step shows for this Calling's Affinity. */
  affinityPickers(c: Character): AffinityPickers;
  /** Why the stored Affinity is illegal, in the words the validator shows (a Weaver's pair); null when it is legal. */
  affinityIssue(c: Character): string | null;
}

/** The implementation of every Calling, in the order the legality step reports their cleared choices. */
const IMPLEMENTATIONS: Record<Calling, CallingImpl> = {
  weaver,
  spirit: spiritCalling,
  master,
};

/** Every Calling's implementation, in a fixed order: loop over these instead of branching on the Calling. */
export const CALLING_IMPLEMENTATIONS: readonly CallingImpl[] = Object.values(IMPLEMENTATIONS);

/** The element pickers this Calling's Affinity needs answered: 'el1', 'el2' (a pair) and 'main' (a Weaver's main element). */
export function elementPicksNeeded(c: Character): ('el1' | 'el2' | 'main')[] {
  const p = implementationFor(c.calling).affinityPickers(c);
  if (p.elementsNote !== null) return [];
  const out: ('el1' | 'el2' | 'main')[] = ['el1'];
  if (p.elements === 'pair') out.push('el2');
  if (p.mainElement) out.push('main');
  return out;
}

/** The implementation for a Calling (a character's `calling`). */
export function implementationFor(calling: Calling): CallingImpl {
  return IMPLEMENTATIONS[calling];
}
