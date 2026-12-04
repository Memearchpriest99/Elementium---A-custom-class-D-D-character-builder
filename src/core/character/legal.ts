// The one way a character becomes a legal character (GLOSSARY.md): every store path runs it, so no stale choice is kept.
import type { Tree } from '../buildTree';
import { clampLevel, revalidate, trimToPool } from '../rules';
import { treeStateOf, type Character } from './character';
import { CALLING_IMPLEMENTATIONS, elementPicksNeeded, implementationFor } from './calling';
import { lookup, type GameData } from './derived';
import { bonusSlotsOf } from './feats';
import { languageSlots } from './languages';
import { toolSlots } from './tools';
import {
  backgroundSkillSlots,
  classSkillOptions,
  duplicateCount,
  ownedBeforeClass,
  raceSkillSlots,
  saveChoiceOptions,
  type SkillSlots,
} from './proficiencies';
import { clearStaleNodePicks } from './nodeChoices';
import { IMMUNITY_LEVEL, RESISTANCE_LEVEL, resistanceOptions } from './features';

/** What makeLegal removed: taken tree nodes, and the stale choices by group (e.g. "Spirit choices"). */
export interface Cleared {
  nodes: string[];
  choices: string[];
}

/**
 * Clears every stale choice and never fills an open one. Runs the Affinity first, then level and tree, then the
 * Calling choices and the Affinity-dependent ones, each checked against what the earlier steps settled.
 */
export function makeLegal(
  character: Character,
  tree: Tree,
  data: GameData,
): { character: Character; cleared: Cleared } {
  const choices: string[] = [];
  const affinity = implementationFor(character.calling).settleAffinity(character);
  const { character: settled, dropped } = settleLevelAndTree(tree, character, affinity);
  let c = settled;
  /** Applies `patch` and names it in the report; a null label only tidies (an empty slot written as null). */
  const clear = (label: string | null, patch: Partial<Character>) => {
    c = { ...c, ...patch };
    if (label) choices.push(label);
  };

  // Element picks answer the pickers of the Calling they were made under, and only those the Calling still asks.
  if (c.elementPicksFor !== null && c.elementPicksFor !== c.calling)
    clear(c.elementPicks.length ? 'element choices' : null, {
      elementPicks: [],
      elementPicksFor: null,
    });
  const needed = elementPicksNeeded(c);
  if (c.elementPicks.some((k) => !needed.includes(k)))
    clear('element choices', { elementPicks: c.elementPicks.filter((k) => needed.includes(k)) });

  // Each Calling clears its own stale choices, against the Affinity the settle above fixed.
  for (const impl of CALLING_IMPLEMENTATIONS) {
    const cleared = impl.clearStale(c, data);
    c = cleared.character;
    for (const label of cleared.cleared) if (!choices.includes(label)) choices.push(label);
  }

  // Elemental Resistance (L6) and One with the Element (L18) follow the elements and their level.
  if (
    c.resistanceType &&
    (c.level < RESISTANCE_LEVEL || !resistanceOptions(c, data).includes(c.resistanceType))
  )
    clear('Elemental Resistance type', { resistanceType: null });
  if (
    c.immunityElement &&
    (c.level < IMMUNITY_LEVEL ||
      !implementationFor(c.calling).primaryElements(c).includes(c.immunityElement))
  )
    clear('immunity element', { immunityElement: null });

  // Race and background: keep every pick that still fits the current race's and background's slots.
  const race = lookup.race(data, c.raceId),
    bg = lookup.background(data, c.backgroundId);
  const options = race?.abilityOptions.length ?? 0;
  if (c.raceOption > 0 && c.raceOption >= options)
    clear('racial ability option', { raceOption: 0 });
  const bonusSlots = bonusSlotsOf(race?.abilityOptions[c.raceOption]);
  const racePicks = fittingSlots(c.racePicks, bonusSlots);
  clear(racePicks.removed ? 'race ability bonuses' : null, { racePicks: racePicks.picks });
  const raceSkills = fittingSkills(c.raceSkills, raceSkillSlots(race));
  if (raceSkills.length < c.raceSkills.length) clear('race skills', { raceSkills });
  const featCount = race?.featCount ?? 0;
  if (c.raceFeats.length > featCount) {
    const chosen = c.raceFeats.slice(featCount).some((f) => f.featId !== null);
    clear(chosen ? 'race feats' : null, { raceFeats: c.raceFeats.slice(0, featCount) });
  }
  const languages = fittingSlots(
    c.languages,
    languageSlots(race, bg).map((s) => s.from),
  );
  clear(languages.removed ? 'languages' : null, { languages: languages.picks });
  const backgroundTools = fittingSlots(
    c.backgroundTools,
    toolSlots(bg).map((s) => s.from),
  );
  clear(backgroundTools.removed ? 'background tools' : null, {
    backgroundTools: backgroundTools.picks,
  });
  const backgroundSkills = fittingSkills(c.backgroundSkills, backgroundSkillSlots(bg));
  if (backgroundSkills.length < c.backgroundSkills.length)
    clear('background skills', { backgroundSkills });
  // One replacement pick per skill both race and background grant outright.
  const overlap = duplicateCount(race, bg);
  if (c.extraSkills.length > overlap)
    clear('replacement skills', { extraSkills: c.extraSkills.slice(0, overlap) });

  // Class skills and the second save follow the Affinity (a skill owned twice is left for the player to resolve).
  const cs = classSkillOptions(c, data.cls, ownedBeforeClass(c, race, bg));
  const classSkills = c.classSkills
    .filter((s) => cs.options.includes(s))
    .slice(0, data.cls.skillPicks);
  if (classSkills.length < c.classSkills.length) clear('class skills', { classSkills });
  if (c.saveChoice && !saveChoiceOptions(c, data.cls).includes(c.saveChoice))
    clear('second saving throw', { saveChoice: null });

  // Chakra node picks last: Tool Mastery follows every proficiency settled above.
  const nodes = clearStaleNodePicks(c, data);
  c = nodes.character;
  choices.push(...nodes.cleared);

  return { character: c, cleared: { nodes: dropped, choices } };
}

/**
 * Positional picks checked slot by slot (slot i offers `slots[i]`): a pick that no longer fits becomes null, an
 * unpicked slot (null, or a gap the picker left) is null, and trailing nulls are dropped. `removed` counts real picks
 * that went, so filling a gap with null is not reported as clearing anything.
 */
function fittingSlots<T extends string>(
  picks: (T | null | undefined)[],
  slots: string[][],
): { picks: (T | null)[]; removed: number } {
  let removed = 0;
  const out: (T | null)[] = [];
  for (let i = 0; i < Math.max(picks.length, slots.length); i++) {
    const p = picks[i] ?? null;
    const fits = p !== null && i < slots.length && slots[i]!.includes(p);
    if (p !== null && !fits) removed++;
    out.push(fits ? p : null);
  }
  while (out.length && out[out.length - 1] === null) out.pop();
  return { picks: out, removed };
}

/** Skill picks still on offer, up to the number of picks (a null `from` means any skill). */
const fittingSkills = (picks: string[], slots: SkillSlots) =>
  picks.filter((s) => slots.from === null || slots.from.includes(s)).slice(0, slots.picks);

/** Drops ASIs, HP rolls and tree nodes above the level, and nodes the Affinity no longer allows; `start` is always taken. */
function settleLevelAndTree(
  T: Tree,
  original: Character,
  c: Character,
): { character: Character; dropped: string[] } {
  const level = clampLevel(c.level);
  const asi = Object.fromEntries(Object.entries(c.asi).filter(([lv]) => Number(lv) <= level));
  const next = { ...c, level, asi, hpRolls: c.hpRolls.slice(0, Math.max(0, level - 1)) };
  const trimmed = { ...next, taken: trimToPool(treeStateOf(next)) };
  const { taken, dropped } = revalidate(T, treeStateOf(trimmed));
  const lost = [
    ...new Set([...original.taken.filter((id) => !trimmed.taken.includes(id)), ...dropped]),
  ];
  return {
    character: { ...trimmed, taken: taken.includes('start') ? taken : ['start', ...taken] },
    dropped: lost,
  };
}
