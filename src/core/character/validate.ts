import { ABILITY_CAP, asiSlotLevels, chooseSlots, featEligibility, featSlots } from './feats';
import { treeStateOf, type Character } from './character';
import { pool, spentOf } from '../rules';
import { equipmentIssues } from './equipment';
import { finalScores, lookup, scoresBeforeAsi, takenFeats, type GameData } from './derived';
import { CALLING_IMPLEMENTATIONS, elementPicksNeeded, implementationFor } from './calling';
import { RESISTANCE_LEVEL, resistanceOf, resistanceOptions } from './features';
import { STUDENT_NODE } from './skills';
import { nodeChoiceIssues } from './nodeChoices';
import { toolIssues } from './tools';
import { languageIssues } from './languages';
import { isValidPointBuy, pointsLeft } from './pointBuy';
import {
  backgroundSkillSlots,
  classSkillOptions,
  duplicateCount,
  ownedBeforeClass,
  ownedFixedSkills,
  raceSkillSlots,
  saveChoiceOptions,
} from './proficiencies';

export type StepId =
  | 'basics'
  | 'race'
  | 'affinity'
  | 'stats'
  | 'background'
  | 'skills'
  | 'equipment'
  | 'feats'
  | 'tree';
export interface Issue {
  step: StepId;
  message: string;
}

/** Everything still missing or illegal, grouped by wizard step. Empty = a complete character. */
/** The wizard steps that still have an open choice: each counts once however many choices it holds. Chakra appears
 * only from level 2 until its points are spent (at level 1 the pool is empty, so the step is locked and absent). */
export function unfilledSections(issues: readonly Issue[]): StepId[] {
  return [...new Set(issues.map((i) => i.step))];
}

export const unfilledLabel = (n: number) => `${n} section${n === 1 ? '' : 's'} unfilled`;

export function validateCharacter(c: Character, d: GameData): Issue[] {
  const issues: Issue[] = [];
  const add = (step: StepId, message: string) => issues.push({ step, message });
  const race = lookup.race(d, c.raceId),
    bg = lookup.background(d, c.backgroundId);

  if (!c.name.trim()) add('basics', 'Give your character a name');

  if (!race) add('race', 'Choose a race');
  else {
    const opt = race.abilityOptions[c.raceOption];
    const need = chooseSlots(opt).reduce((n, g) => n + g.count, 0);
    if (c.racePicks.slice(0, need).filter(Boolean).length < need)
      add('race', `Pick ${need} racial ability bonus${need > 1 ? 'es' : ''}`);
    const rs = raceSkillSlots(race);
    if (c.raceSkills.length < rs.picks)
      add('race', `Pick ${rs.picks} racial skill${rs.picks > 1 ? 's' : ''}`);
  }

  const affinityIssue = implementationFor(c.calling).affinityIssue(c);
  if (affinityIssue) add('affinity', affinityIssue);
  else if (!elementPicksNeeded(c).every((k) => c.elementPicks.includes(k)))
    add('affinity', 'Choose your element' + (elementPicksNeeded(c).length > 1 ? 's' : ''));

  if (!isValidPointBuy(c.baseScores))
    add('stats', 'Point buy is over budget or out of range (8-15)');
  else if (pointsLeft(c.baseScores) > 0)
    add('stats', `${pointsLeft(c.baseScores)} point-buy points unspent`);

  if (!bg) add('background', 'Choose a background');
  else {
    const bs = backgroundSkillSlots(bg);
    if (c.backgroundSkills.length < bs.picks)
      add('background', `Pick ${bs.picks} background skill${bs.picks > 1 ? 's' : ''}`);
  }

  for (const m of toolIssues(c, bg)) add('background', m);

  const cls = d.cls;
  if (c.classSkills.length < cls.skillPicks) add('skills', `Pick ${cls.skillPicks} class skills`);
  const cs = classSkillOptions(c, cls, ownedBeforeClass(c, race, bg));
  const keyedChosen = c.classSkills.filter((s) => cs.keyed.includes(s)).length;
  if (c.classSkills.length >= cls.skillPicks && keyedChosen < cs.keyedRequired) {
    add(
      'skills',
      `Pick ${cs.keyedRequired} class skill${cs.keyedRequired > 1 ? 's' : ''} from your elements' skills`,
    );
  }
  if (!c.saveChoice || !saveChoiceOptions(c, cls).includes(c.saveChoice))
    add('skills', 'Choose your second saving throw proficiency');
  const dupes = duplicateCount(race, bg);
  if (c.extraSkills.length < dupes)
    add(
      'skills',
      `Pick ${dupes} replacement skill${dupes > 1 ? 's' : ''} (race and background overlap)`,
    );
  const all = [
    ...ownedFixedSkills(c, race, bg),
    ...c.raceSkills,
    ...c.backgroundSkills,
    ...c.classSkills,
    ...c.extraSkills,
    ...(c.taken.includes(STUDENT_NODE) && c.nodePicks[STUDENT_NODE]
      ? [c.nodePicks[STUDENT_NODE]]
      : []),
  ];
  if (new Set(all).size < all.length) add('skills', 'The same skill is granted twice');

  for (const m of languageIssues(c, race, bg)) add('skills', m);

  if (
    c.equipment.length < cls.equipment.length ||
    cls.equipment.some((_, i) => c.equipment[i] === undefined)
  ) {
    add('equipment', 'Choose your starting equipment');
  }
  for (const m of equipmentIssues(c, d)) add('equipment', m);

  if (c.level >= RESISTANCE_LEVEL && resistanceOptions(c, d).length > 1 && !resistanceOf(c, d)) {
    add('affinity', `Level ${RESISTANCE_LEVEL}: choose your Elemental Resistance damage type`);
  }

  for (const impl of CALLING_IMPLEMENTATIONS)
    for (const m of impl.openChoices(c, d)) add('affinity', m);

  for (const lv of asiSlotLevels(c, cls)) {
    const a = c.asi[String(lv)];
    if (!a) add('feats', `Level ${lv}: choose an ability score improvement or a feat`);
    else if (a.kind === 'asi' && a.picks.length < 2)
      add('feats', `Level ${lv}: pick two ability increases`);
    else if (a.kind === 'asi') {
      const before = scoresBeforeAsi(c, d, lv);
      for (const ab of new Set(a.picks)) {
        if (before[ab] + a.picks.filter((p) => p === ab).length > ABILITY_CAP)
          add('feats', `Level ${lv}: ${ab.toUpperCase()} cannot go above ${ABILITY_CAP}`);
      }
    }
  }
  const names = takenFeats(c, d).map((t) => t.feat.name);
  for (const slot of featSlots(c, race, cls)) {
    const feat = lookup.feat(d, slot.pick?.featId ?? null);
    if (!feat) {
      add('feats', `${slot.label}: choose a feat`);
      continue;
    }
    const elig = featEligibility(feat, {
      scores: finalScores(c, d, slot.key),
      race,
      level: c.level,
      cls,
      character: c,
      takenFeatNames: names.filter((n) => n !== feat.name),
    });
    if (!elig.ok) add('feats', `${slot.label}: ${feat.name} requires ${elig.reasons.join(', ')}`);
    const need = chooseSlots(feat.abilityOptions[0]).reduce((n, g) => n + g.count, 0);
    if ((slot.pick?.abilityPicks.length ?? 0) < need)
      add(
        'feats',
        `${slot.label}: ${feat.name} needs ${need} ability choice${need > 1 ? 's' : ''}`,
      );
  }
  if (new Set(names).size < names.length) add('feats', 'The same feat is taken twice');
  for (const m of nodeChoiceIssues(c)) add('tree', m);
  // a finished character has spent every chakra point it has earned
  const unspent = pool(treeStateOf(c)) - spentOf(c.taken);
  if (unspent > 0)
    add('tree', `Spend your ${unspent} remaining chakra point${unspent > 1 ? 's' : ''}`);
  return issues;
}
