import type { Ability, Background, ClassData, Race, SkillGrant } from '../../data/schemas';
import type { Character } from './character';
import { SKILLS, SKILL_BY_ID, STUDENT_NODE } from './skills';

/** The skill Student of the Elements gave, while that node is taken. */
const studentSkill = (c: Character): string[] => {
  const s = c.taken.includes(STUDENT_NODE) ? c.nodePicks[STUDENT_NODE] : undefined;
  return s && SKILL_BY_ID.has(s) ? [s] : [];
};
import { implementationFor } from './calling';

/** The spellcasting ability is the main ability (Spirit is fixed to Wisdom, otherwise set by the main element), frozen once the character is built (see docx). */
export function spellAbility(c: Character, cls: ClassData): Ability {
  return implementationFor(c.calling).mainAbility(c, cls);
}

export function classProficiencies(c: Character, cls: ClassData) {
  return (
    cls.proficienciesByAbility[implementationFor(c.calling).mainAbility(c, cls)] ?? {
      armor: [],
      weapons: [],
    }
  );
}

export function saveChoiceOptions(c: Character, cls: ClassData): Ability[] {
  const main = implementationFor(c.calling).mainAbility(c, cls);
  return cls.saveChoices.filter((a) => a !== main);
}

/** Abilities of the elemental attributes (primary elements). */
export function elementalAbilities(c: Character, cls: ClassData): Ability[] {
  return [
    ...new Set(
      implementationFor(c.calling)
        .primaryElements(c)
        .map((e) => cls.elementAbility[e]!),
    ),
  ];
}

/**
 * Class skills. `keyed` are the skills of your elemental attributes (a Weaver's two chosen elements are both included). At least `keyedRequired` picks must come from `keyed`; the other
 * `anyPicks` may be any skill. Normally both picks are keyed; a Master of Earth has only Athletics
 * (one keyed pick + one free pick) and a Master of Metal has none (two free picks). Skills you already
 * own (from race, background or replacements) cannot be picked again, so an owned keyed skill no
 * longer counts toward the keyed requirement.
 */
export function classSkillOptions(c: Character, cls: ClassData, owned: string[] = []) {
  const abilities = elementalAbilities(c, cls);
  const keyed = SKILLS.filter((s) => abilities.includes(s.ability)).map((s) => s.id);
  const keyedAvailable = keyed.filter((id) => !owned.includes(id));
  const keyedRequired = Math.min(cls.skillPicks, keyedAvailable.length);
  const anyPicks = cls.skillPicks - keyedRequired;
  return {
    keyed,
    keyedRequired,
    anyPicks,
    /** every skill that may appear in the picker (all of them when a free pick exists) */
    options: anyPicks > 0 ? SKILLS.map((s) => s.id) : keyed,
    anySkill: anyPicks > 0,
  };
}

/** Skills owned before class picks: race and background grants plus replacement picks. */
export function ownedBeforeClass(
  c: Character,
  race: Race | undefined,
  bg: Background | undefined,
): string[] {
  return [
    ...ownedFixedSkills(c, race, bg),
    ...c.raceSkills,
    ...c.backgroundSkills,
    ...c.extraSkills,
    ...studentSkill(c),
  ];
}

export interface SkillSlots {
  fixed: string[];
  picks: number;
  from: string[] | null;
}
const slotsOf = (g: SkillGrant | undefined): SkillSlots => ({
  fixed: g?.fixed.filter((s) => SKILL_BY_ID.has(s)) ?? [],
  picks: (g?.any ?? 0) + (g?.choose?.count ?? 0),
  from: g?.choose && !g.any ? g.choose.from.filter((s) => SKILL_BY_ID.has(s)) : null,
});
export const raceSkillSlots = (race: Race | undefined) => slotsOf(race?.skills);
export const backgroundSkillSlots = (bg: Background | undefined) => slotsOf(bg?.skills);

/** Skills granted outright by race and background (before any picks). */
export function ownedFixedSkills(
  _c: Character,
  race: Race | undefined,
  bg: Background | undefined,
): string[] {
  return [...raceSkillSlots(race).fixed, ...backgroundSkillSlots(bg).fixed];
}

/** Number of replacement picks owed because race and background grant the same fixed skill. */
export function duplicateCount(race: Race | undefined, bg: Background | undefined): number {
  const r = raceSkillSlots(race).fixed,
    b = backgroundSkillSlots(bg).fixed;
  return r.filter((s) => b.includes(s)).length;
}

export function allSkills(
  c: Character,
  race: Race | undefined,
  bg: Background | undefined,
): Set<string> {
  return new Set([
    ...ownedFixedSkills(c, race, bg),
    ...c.raceSkills,
    ...c.backgroundSkills,
    ...c.classSkills,
    ...c.extraSkills,
    ...studentSkill(c),
  ]);
}
