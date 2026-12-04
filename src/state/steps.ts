import { asiSlotLevels } from '../core/character/feats';
import { lookup, type GameData } from '../core/character/derived';
import type { Character } from '../core/character/character';
import { validateCharacter } from '../core/character/validate';
import type { StepId } from './store';

/** Every wizard step in order. The labels are the ones the progress bar shows. */
export const STEP_ORDER: StepId[] = [
  'basics',
  'race',
  'affinity',
  'stats',
  'background',
  'skills',
  'equipment',
  'feats',
  'tree',
  'sheet',
];

export const STEP_LABELS: Record<StepId, string> = {
  basics: 'Basics',
  race: 'Race',
  affinity: 'Calling',
  stats: 'Stats',
  background: 'Background',
  skills: 'Proficiencies',
  equipment: 'Equipment',
  feats: 'Feats & ASI',
  tree: 'Chakra',
  sheet: 'Sheet',
};

/**
 * The steps this character goes through. Feats & ASI appears when the race grants a feat
 * pick, and also once the character reaches an ability score improvement level: those
 * choices live on the same step, so they cannot be hidden.
 */
export function visibleSteps(c: Character, d: GameData): StepId[] {
  const race = lookup.race(d, c.raceId);
  const hasFeats = (race?.featCount ?? 0) > 0 || asiSlotLevels(c, d.cls).length > 0;
  return STEP_ORDER.filter((s) => s !== 'feats' || hasFeats);
}

/** The visible steps that come before the first one with issues: the ones a finished character has passed. */
export function completedSteps(c: Character, d: GameData): StepId[] {
  const issues = validateCharacter(c, d);
  const done: StepId[] = [];
  for (const s of visibleSteps(c, d)) {
    if (issues.some((i) => i.step === s)) break;
    done.push(s);
  }
  return done;
}
