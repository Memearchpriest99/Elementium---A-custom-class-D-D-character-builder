import type { Character } from './character';
import { lookup, takenFeats, type GameData } from './derived';
import { classProficiencies } from './proficiencies';
import { implementationFor } from './calling';
import { ABILITY_NAME, SKILL_BY_ID } from './skills';
import { languageName } from './languages';
import { humanTool } from './backgroundSummary';
import { openNodeChoices } from './nodeChoices';
import { fixedTools, toolSlots } from './tools';

export type ProficiencyCategory = 'saves' | 'skills' | 'languages' | 'armor' | 'weapons' | 'tools';

/** One proficiency the character has without choosing it on the Proficiencies step, and everything that grants it. */
export interface AutoProficiency {
  id: string;
  name: string;
  /** Human-readable sources, e.g. "Dragonborn", "Acolyte", "Elementium class", "Resilient feat". */
  sources: string[];
}

export type ProficiencySources = Record<ProficiencyCategory, AutoProficiency[]>;

const capitalise = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** The Elementium class grants its armor, weapons and main-ability save. */
export const CLASS_SOURCE = 'Elementium class';

function addGrant(list: AutoProficiency[], id: string, name: string, source: string): void {
  const hit = list.find((p) => p.id === id);
  if (!hit) list.push({ id, name, sources: [source] });
  else if (!hit.sources.includes(source)) hit.sources.push(source);
}

/**
 * Every proficiency the character has automatically (not picked on the Proficiencies step), with the sources
 * that grant it: race and background fixed grants, the race and background skill picks made on their own steps
 * (locked here), the Elementium class's armor, weapons and main-ability save, and feats that grant saves (Resilient).
 * Choices the player makes on the Proficiencies step (class skills, replacement skills, the second save, language
 * picks) are not included: they are stored fields the step itself edits.
 */
export function proficiencySources(c: Character, d: GameData): ProficiencySources {
  const race = lookup.race(d, c.raceId),
    bg = lookup.background(d, c.backgroundId);
  const out: ProficiencySources = {
    saves: [],
    skills: [],
    languages: [],
    armor: [],
    weapons: [],
    tools: [],
  };

  const main = implementationFor(c.calling).mainAbility(c, d.cls);
  addGrant(out.saves, main, ABILITY_NAME[main], CLASS_SOURCE);
  for (const { feat, pick } of takenFeats(c, d))
    if (feat.name === 'Resilient')
      for (const a of pick.abilityPicks)
        addGrant(out.saves, a, ABILITY_NAME[a], `${feat.name} feat`);

  const skillName = (id: string) => SKILL_BY_ID.get(id)?.name ?? id;
  if (race) {
    for (const s of race.skills.fixed) addGrant(out.skills, s, skillName(s), race.name);
    for (const l of race.languages.fixed) addGrant(out.languages, l, languageName(l), race.name);
  }
  if (bg) {
    for (const s of bg.skills.fixed) addGrant(out.skills, s, skillName(s), bg.name);
    for (const l of bg.languages.fixed) addGrant(out.languages, l, languageName(l), bg.name);
    for (const t of fixedTools(bg)) addGrant(out.tools, t, capitalise(humanTool(t)), bg.name);
  }
  for (const s of c.raceSkills)
    addGrant(out.skills, s, skillName(s), `${race?.name ?? 'Race'} choice`);
  for (const s of c.backgroundSkills)
    addGrant(out.skills, s, skillName(s), `${bg?.name ?? 'Background'} choice`);

  for (const t of c.backgroundTools.slice(0, toolSlots(bg).length))
    if (t) addGrant(out.tools, t, capitalise(t), `${bg?.name ?? 'Background'} choice`);

  for (const n of openNodeChoices(c)) {
    const pick = c.nodePicks[n.nodeId];
    if (!pick) continue;
    if (SKILL_BY_ID.has(pick)) addGrant(out.skills, pick, skillName(pick), n.name);
    else addGrant(out.tools, pick, capitalise(humanTool(pick)), n.name);
  }

  const prog = classProficiencies(c, d.cls);
  for (const a of prog.armor) addGrant(out.armor, a, a, CLASS_SOURCE);
  for (const w of prog.weapons) addGrant(out.weapons, w, w, CLASS_SOURCE);

  return out;
}
