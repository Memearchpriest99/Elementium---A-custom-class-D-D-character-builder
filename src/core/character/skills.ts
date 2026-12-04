import type { Ability } from '../../data/schemas';

export interface SkillDef {
  id: string;
  name: string;
  ability: Ability;
}

/** The 18 PHB skills. Ids match the keys used by the 5e.tools data (lowercase, spaces kept). */
export const SKILLS: SkillDef[] = [
  { id: 'acrobatics', name: 'Acrobatics', ability: 'dex' },
  { id: 'animal handling', name: 'Animal Handling', ability: 'wis' },
  { id: 'arcana', name: 'Arcana', ability: 'int' },
  { id: 'athletics', name: 'Athletics', ability: 'str' },
  { id: 'deception', name: 'Deception', ability: 'cha' },
  { id: 'history', name: 'History', ability: 'int' },
  { id: 'insight', name: 'Insight', ability: 'wis' },
  { id: 'intimidation', name: 'Intimidation', ability: 'cha' },
  { id: 'investigation', name: 'Investigation', ability: 'int' },
  { id: 'medicine', name: 'Medicine', ability: 'wis' },
  { id: 'nature', name: 'Nature', ability: 'int' },
  { id: 'perception', name: 'Perception', ability: 'wis' },
  { id: 'performance', name: 'Performance', ability: 'cha' },
  { id: 'persuasion', name: 'Persuasion', ability: 'cha' },
  { id: 'religion', name: 'Religion', ability: 'int' },
  { id: 'sleight of hand', name: 'Sleight of Hand', ability: 'dex' },
  { id: 'stealth', name: 'Stealth', ability: 'dex' },
  { id: 'survival', name: 'Survival', ability: 'wis' },
];

/** The two Chakra nodes that store a pick on the character (see nodeChoices.ts). */
export const STUDENT_NODE = 'inner-r1-02';
export const TOOL_MASTERY_NODE = 'outer-light-utility-b';

export const SKILL_BY_ID = new Map(SKILLS.map((s) => [s.id, s]));
/** "Insight (Wis)": a skill name with its ability, for every list of granted skills. */
export function skillLabel(id: string): string {
  const s = SKILL_BY_ID.get(id);
  if (!s) return id;
  return `${s.name} (${s.ability[0]!.toUpperCase()}${s.ability.slice(1)})`;
}

export const ABILITY_NAME: Record<Ability, string> = {
  str: 'Strength',
  dex: 'Dexterity',
  con: 'Constitution',
  int: 'Intelligence',
  wis: 'Wisdom',
  cha: 'Charisma',
};
