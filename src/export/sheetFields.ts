import { EL_NAME } from '../core/config';
import { capitalise } from '../core/character/callingText';
import { affinityLine, type Character } from '../core/character/character';
import { implementationFor } from '../core/character/calling';
import { computeDerived, lookup, takenFeats, type GameData } from '../core/character/derived';
import { equipmentLabels } from '../core/character/equipment';
import { nodePickSummaries } from '../core/character/nodeChoices';
import { proficiencySources } from '../core/character/proficiencySources';
import { ADVANCED_BENDER_LEVEL, bonusBendingCost } from '../core/character/features';
import { damageTypesFor } from '../core/character/callingAffinity';
import { knownLanguages, languageName } from '../core/character/languages';
import { fmtMod } from '../core/character/pointBuy';
import { SKILLS } from '../core/character/skills';
import { ABILITIES, type Ability } from '../data/schemas';

/**
 * Field names of the official 2014 character sheet (5E_CharacterSheet_Fillable.pdf). Several names
 * really do end in spaces. The proficiency checkboxes are unnamed ("Check Box N"); the numbers below
 * were matched to their saves and skills by position on the page (boxes 12-17 are death saves).
 */
const ABILITY_FIELD: Record<
  Ability,
  { score: string; mod: string; save: string; saveBox: string }
> = {
  str: { score: 'STR', mod: 'STRmod', save: 'ST Strength', saveBox: 'Check Box 11' },
  dex: { score: 'DEX', mod: 'DEXmod ', save: 'ST Dexterity', saveBox: 'Check Box 18' },
  con: { score: 'CON', mod: 'CONmod', save: 'ST Constitution', saveBox: 'Check Box 19' },
  int: { score: 'INT', mod: 'INTmod', save: 'ST Intelligence', saveBox: 'Check Box 20' },
  wis: { score: 'WIS', mod: 'WISmod', save: 'ST Wisdom', saveBox: 'Check Box 21' },
  cha: { score: 'CHA', mod: 'CHamod', save: 'ST Charisma', saveBox: 'Check Box 22' },
};
const SKILL_FIELD: Record<string, { field: string; box: string }> = {
  acrobatics: { field: 'Acrobatics', box: 'Check Box 23' },
  'animal handling': { field: 'Animal', box: 'Check Box 24' },
  arcana: { field: 'Arcana', box: 'Check Box 25' },
  athletics: { field: 'Athletics', box: 'Check Box 26' },
  deception: { field: 'Deception ', box: 'Check Box 27' },
  history: { field: 'History ', box: 'Check Box 28' },
  insight: { field: 'Insight', box: 'Check Box 29' },
  intimidation: { field: 'Intimidation', box: 'Check Box 30' },
  investigation: { field: 'Investigation ', box: 'Check Box 31' },
  medicine: { field: 'Medicine', box: 'Check Box 32' },
  nature: { field: 'Nature', box: 'Check Box 33' },
  perception: { field: 'Perception ', box: 'Check Box 34' },
  performance: { field: 'Performance', box: 'Check Box 35' },
  persuasion: { field: 'Persuasion', box: 'Check Box 36' },
  religion: { field: 'Religion', box: 'Check Box 37' },
  'sleight of hand': { field: 'SleightofHand', box: 'Check Box 38' },
  stealth: { field: 'Stealth ', box: 'Check Box 39' },
  survival: { field: 'Survival', box: 'Check Box 40' },
};

export interface SheetValues {
  text: Record<string, string>;
  checks: string[];
}

/** The standard PDF fonts only cover Windows-1252: swap common typography, drop anything else. */
export function toWinAnsi(s: string): string {
  return (
    s
      .replace(/[‘’‛]/g, "'")
      .replace(/[“”]/g, '"')
      .replace(/[–—]/g, '-')
      .replace(/…/g, '...')
      .replace(/[•‣]/g, '-')
      .replace(new RegExp(String.fromCharCode(160), 'g'), ' ')
      // eslint-disable-next-line no-control-regex
      .replace(/[^\u0009\u000A -~¡-ÿ]/g, '?')
  );
}

const firstSentence = (t: string, max = 260) => {
  const one = t.replace(/\s+/g, ' ').trim();
  const cut = one.length > max ? one.slice(0, max).replace(/\s\S*$/, '') + '...' : one;
  return cut;
};

/** Everything the app knows, laid out for the official sheet's fields. */
export function sheetValues(c: Character, d: GameData): SheetValues {
  const x = computeDerived(c, d);
  const race = lookup.race(d, c.raceId),
    bg = lookup.background(d, c.backgroundId);
  const feats = takenFeats(c, d);
  const els = implementationFor(c.calling).primaryElements(c);
  const text: Record<string, string> = {};
  const checks: string[] = [];

  const name = c.name.trim() || 'Unnamed';
  text['CharacterName'] = name;
  text['CharacterName 2'] = name;
  text['ClassLevel'] = `Elementium ${c.level} (${implementationFor(c.calling).name})`;
  text['Background'] = bg?.name ?? '';
  text['Race '] = race?.name ?? '';

  for (const a of ABILITIES) {
    const f = ABILITY_FIELD[a];
    text[f.score] = String(x.scores[a]);
    text[f.mod] = fmtMod(x.mods[a]);
    text[f.save] = fmtMod(x.saves[a].bonus);
    if (x.saves[a].prof) checks.push(f.saveBox);
  }
  for (const s of SKILLS) {
    const f = SKILL_FIELD[s.id]!;
    text[f.field] = fmtMod(x.skills[s.id]!.bonus);
    if (x.skills[s.id]!.prof) checks.push(f.box);
  }
  text['ProfBonus'] = `+${x.prof}`;
  text['Passive'] = String(x.passivePerception);
  text['AC'] = String(x.ac);
  text['Initiative'] = fmtMod(x.initiative);
  text['Speed'] = `${x.speed} ft`;
  text['HPMax'] = String(x.hp);
  text['HPCurrent'] = String(x.hp);
  text['HD'] = `d${d.cls.hitDie}`;
  text['HDTotal'] = `${c.level}d${d.cls.hitDie}`;

  // attacks: Elemental Bolt, plus the Ward from level 2
  const dmg = implementationFor(c.calling).damageTypes(c, d);
  text['Wpn Name'] = 'Elemental Bolt';
  text['Wpn1 AtkBonus'] = fmtMod(x.boltAttack);
  text['Wpn1 Damage'] =
    dmg.length === 1
      ? `${d.cls.elementBending.die} ${dmg[0]}`
      : `${d.cls.elementBending.die} (see below)`;
  if (x.ward) {
    text['Wpn Name 2'] = 'Elemental Ward';
    text['Wpn2 AtkBonus '] = '-';
    text['Wpn2 Damage '] =
      `-${d.cls.elementalWard.die}${x.ward.flat >= 0 ? '+' : ''}${x.ward.flat}`;
  }
  text['AttacksSpellcasting'] = [
    `Elemental Bending: Action, or ${bonusBendingCost(c.level, d.cls)} chi for a Bonus Action. Bolt ${d.cls.elementBending.range} ft, ${d.cls.elementBending.die}.`,
    ...els.map((e) => `${EL_NAME[e]}: ${damageTypesFor(d, [e]).map(capitalise).join(', ')}`),
    ...(x.ward
      ? [
          `Elemental Ward (Reaction, ${d.cls.elementalWard.cost} chi): reduce damage by ${d.cls.elementalWard.die}+${x.ward.flat}, +${x.prof} vs ${x.ward.wardTypes.join('/')}.`,
        ]
      : []),
  ].join('\n');

  const chosen = equipmentLabels(c, d);
  text['Equipment'] = [
    ...chosen.map(capitalise),
    ...(bg?.equipment ? [`Background: ${bg.equipment}`] : []),
  ].join('\n');
  const tools = proficiencySources(c, d).tools.map((t) => t.name.toLowerCase());
  text['ProficienciesLang'] = [
    `Armor: ${x.armor.join(', ') || 'none'}`,
    `Weapons: ${x.weapons.join(', ')}`,
    ...(tools.length ? [`Tools: ${tools.join(', ')}`] : []),
    ...nodePickSummaries(c, d).map((s) => s.text),
    `Languages: ${knownLanguages(c, race, bg).map(languageName).join(', ') || 'none'}`,
  ].join('\n');

  text['Features and Traits'] = [
    `Elemental Calling: ${affinityLine(c)}`,
    `Elemental Bending: bend an element (minor utility) or bolt a target within ${d.cls.elementBending.range} ft; Action, or ${bonusBendingCost(c.level, d.cls)} chi as a Bonus Action`,
    ...(c.level >= ADVANCED_BENDER_LEVEL
      ? [`Elemental Bending: up to ${x.boltsPerAction} bolts or Bends per Action (Bonus Action: 1)`]
      : []),
    ...(x.immunities.length
      ? [
          `One with the Element: immune to ${x.immunities.join(', ')}${x.resistances.length ? `; resistant to ${x.resistances.join(', ')}` : ''}`,
        ]
      : x.resistances.length
        ? [`Elemental Resistance: ${x.resistances.join(', ')}`]
        : []),
    `Chi: ${x.chi.max} points; short rest (once a day) up to ${x.chi.shortRestFloor}, long rest all`,
    ...(c.level >= 2
      ? [
          `Chakra: ${x.chakra} points for the skill tree (see tree page)`,
          `Elemental Ward: Reaction, ${d.cls.elementalWard.cost} chi, reduce damage`,
        ]
      : []),
    ...(race?.traits.filter((t) => t.name).length
      ? [
          `Racial traits: ${race.traits
            .filter((t) => t.name)
            .map((t) => t.name)
            .join(', ')}`,
        ]
      : []),
    'Full class text: see the Elementium reference page.',
  ].join('\n');
  text['Feat+Traits'] = feats
    .map(
      (f) =>
        `${f.feat.name}${f.pick.abilityPicks.length ? ` (${f.pick.abilityPicks.map((a) => a.toUpperCase()).join(', ')})` : ''}: ${firstSentence(f.feat.text)}`,
    )
    .join('\n');

  for (const k of Object.keys(text)) text[k] = toWinAnsi(text[k]!);
  return { text, checks };
}
