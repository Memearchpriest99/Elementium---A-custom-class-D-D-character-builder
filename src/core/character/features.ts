import { ELEMENTS, type Element } from '../config';
import type { Character } from './character';
import { CALLING_IMPLEMENTATIONS, implementationFor, type CallingEntry } from './calling';
import type { ClassData, NodeAbility } from '../../data/schemas';
import type { GameData } from './derived';

export const RESISTANCE_LEVEL = 6;
export const IMMUNITY_LEVEL = 18;
export const ADVANCED_BENDER_LEVEL = 5;
export const EXPERT_BENDER_LEVEL = 11;

/** Bolts or Bends one Action of Elemental Bending gives: 1, then 3 (Advanced Bender, L5), then 4 (Expert Bender, L11). */
export const boltsPerAction = (level: number) =>
  level >= EXPERT_BENDER_LEVEL ? 4 : level >= ADVANCED_BENDER_LEVEL ? 3 : 1;

/** Elemental Resistance (L6) is on the character's sheet at this level. */
export const resistanceUnlocked = (c: Character) => c.level >= RESISTANCE_LEVEL;
/** One with the Element (L18) is on the character's sheet at this level. */
export const immunityUnlocked = (c: Character) => c.level >= IMMUNITY_LEVEL;
/** The Advanced Bend utilities (Expert Bender, L11) apply at this level. */
export const advancedBendsUnlocked = (c: Character) => c.level >= EXPERT_BENDER_LEVEL;

/** Chi spent to use Elemental Bending as a Bonus Action: free before level 5, then 1. */
export const bonusBendingCost = (level: number, cls: ClassData) =>
  level < cls.chi.freeBonusBelowLevel ? 0 : cls.chi.bonusActionCost;

/** Damage types Elemental Resistance (L6) can be set to: the Calling's own (see the Calling interface). */
export function resistanceOptions(c: Character, d: GameData): string[] {
  return implementationFor(c.calling).resistanceOptions(c, d);
}

/** The chosen resistance, or the only option when there is just one; null while a choice is missing. */
export function resistanceOf(c: Character, d: GameData): string | null {
  if (c.level < RESISTANCE_LEVEL) return null;
  const opts = resistanceOptions(c, d);
  if (opts.length === 1) return opts[0]!;
  return c.resistanceType && opts.includes(c.resistanceType) ? c.resistanceType : null;
}

/** One with the Element (L18): the Elemental Resistance type becomes an immunity (one damage type; empty until chosen / unlocked). */
export function immunitiesOf(c: Character, d: GameData): string[] {
  if (c.level < IMMUNITY_LEVEL) return [];
  const t = resistanceOf(c, d);
  return t ? [t] : [];
}

/**
 * Damage resistances from the class: the Elemental Resistance type (L6), and from One with the Element (L18, when that
 * type becomes an immunity) the other damage types of the main element. A Spirit's Light or Dark deals one type only, so
 * it gains no other resistance. Empty until the type is chosen.
 */
export function resistancesOf(c: Character, d: GameData): string[] {
  const t = resistanceOf(c, d);
  if (!t) return [];
  if (c.level < IMMUNITY_LEVEL) return [t];
  return implementationFor(c.calling).otherResistances(c, d, t);
}

/** The variant(s) of an advanced node that apply to this character: Master one element, Weaver two, Spirit Light and Dark. */
export function variantsFor(
  c: Character,
  node: NodeAbility | undefined,
): { element: Element; text: string }[] {
  if (!node?.elementModifiers) return [];
  return implementationFor(c.calling)
    .primaryElements(c)
    .flatMap((element) => {
      const text = node.elementModifiers![element];
      return text ? [{ element, text }] : [];
    });
}

/**
 * The element variants the tree tooltip lists: the character's own (`variantsFor`), or every variant in element order
 * when `showAll` is set (Shift held) or the character has no element yet.
 */
export function variantsToShow(
  c: Character,
  node: NodeAbility | undefined,
  showAll: boolean,
): { element: Element; text: string }[] {
  if (!showAll && implementationFor(c.calling).primaryElements(c).length > 0)
    return variantsFor(c, node);
  if (!node?.elementModifiers) return [];
  return ELEMENTS.flatMap((element) => {
    const text = node.elementModifiers![element];
    return text ? [{ element, text }] : [];
  });
}

/** Calling text for the sheet and the PDF reference page, in level order, honouring the Unawakened fallback. */
export function callingEntries(c: Character, d: GameData): CallingEntry[] {
  return CALLING_IMPLEMENTATIONS.flatMap((impl) => impl.entries(c, d));
}
