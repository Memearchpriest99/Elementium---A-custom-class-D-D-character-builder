// The Affinity answers the Callings share: the damage types of a set of elements, the main element's Elemental Resistance
// options, and the main ability of an element-based Calling. One helper each, so no Calling keeps its own copy.
import type { Element } from '../config';
import type { Ability, ClassData } from '../../data/schemas';
import type { Character } from './character';
import type { GameData } from './derived';

/** The damage types the class's Elemental Bending table gives these elements, each once, in table order. */
export const damageTypesFor = (d: GameData, elements: readonly Element[]): string[] => [
  ...new Set(elements.flatMap((e) => d.cls.elementBending.elements[e]?.damage ?? [])),
];

/** The damage types Elemental Resistance (L6) offers: the main element's share of the Calling's damage-type answer. */
export const mainElementResistances = (c: Character, d: GameData): string[] =>
  damageTypesFor(d, [c.mainElement]);

/** The further damage types One with the Element (L18) adds beyond `type`: the main element's, less `type`. */
export const otherMainElementResistances = (c: Character, d: GameData, type: string): string[] =>
  mainElementResistances(c, d).filter((x) => x !== type);

/** The main ability of a Calling whose element is its main element (the Master and the Weaver). */
export const mainElementAbility = (c: Character, cls: ClassData): Ability =>
  cls.elementAbility[c.mainElement] ?? 'cha';
