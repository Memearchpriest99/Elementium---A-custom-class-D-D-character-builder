import racePrompts from '../../../scripts/imagegen/race-prompts.json';
import words from '../../data/portraitWords.json';
import type { GameData } from './derived';
import { lookup } from './derived';
import type { Character } from './character';
import { CLIP_CONTEXT, clipTokens } from './clipTokenizer';

/**
 * The text prompt of an AI portrait: the race (mapped to the nearest species Dungeons-and-Diffusion was trained on, reusing
 * scripts/imagegen/race-prompts.json), the background (mapped to the nearest trained class word), then the Appearance text
 * uncut. The Calling and level are not used. The text encoder reads 77 tokens, so the Appearance box gets what the fixed
 * part leaves over (appearanceBudget).
 */
export const TRAINED_RACES: readonly string[] = words.races;
export const TRAINED_CLASSES = [
  'Artificer',
  'Bard',
  'Barbarian',
  'Cleric',
  'Fighter',
  'Druid',
  'Monk',
  'Paladin',
  'Rogue',
  'Ranger',
  'Sorcerer',
  'Warlock',
  'Wizard',
  'Noble',
  'Townsperson',
] as const;

const GENASI = ['air', 'earth', 'fire', 'water'];
const nearest = new Map(racePrompts.races.map((r) => [r.race, r.nearest ?? r.key]));
const fallback = words.raceFallback as Record<string, string>;
const classOf = words.backgrounds as Record<string, string>;

/** The trained race key (e.g. 'air_genasi', 'elf') nearest to a race and subrace name. */
export function trainedRace(raceName: string, subraceName: string | null): string {
  if (raceName === 'Genasi') {
    const el = GENASI.find((e) => subraceName?.toLowerCase().startsWith(e));
    if (el) return el + '_genasi';
  }
  if (raceName === 'Elf' && subraceName === 'Drow') return 'drow';
  const key = nearest.get(raceName) ?? fallback[raceName] ?? raceName.toLowerCase();
  const k = key.replace(/-/g, '').replace(/^dragonborn.*/, 'dragonborn');
  return TRAINED_RACES.includes(k) ? k : (fallback[raceName] ?? nearest.get(raceName) ?? 'human');
}

/** The trained class word nearest to a background name, or null when unknown. */
export const trainedClass = (backgroundName: string | null): string | null =>
  (backgroundName && classOf[backgroundName]) || null;

/** Race and background words of a character (null background = none picked). */
export function portraitWords(c: Character, d: GameData): { race: string; cls: string | null } {
  const race = lookup.race(d, c.raceId);
  const bg = lookup.background(d, c.backgroundId);
  return {
    race: race ? trainedRace(race.raceName, race.subraceName) : 'human',
    cls: trainedClass(bg?.name ?? null),
  };
}

/** The fixed start of the prompt, ending where the Appearance text goes. */
export function promptPrefix(race: string, cls: string | null): string {
  return `close-up face portrait of a ${race.replace('_', ' ')}${cls ? ' ' + cls : ''}, D&D, fantasy,`;
}

export const portraitPrompt = (race: string, cls: string | null, appearance: string): string =>
  `${promptPrefix(race, cls)} ${appearance}`.trim();

export type AppearanceBudget = {
  /** tokens the Appearance text may use */
  limit: number;
  used: number;
  left: number;
  over: boolean;
  /** rough number of words still fitting (tokens left over this text's tokens per word) */
  wordsLeft: number;
  /** rough number of words to cut when over the limit (0 when not over) */
  wordsOver: number;
};

/** The token budget of the Appearance text: 77 minus start/end tokens minus the fixed race and background share. */
export function appearanceBudget(
  race: string,
  cls: string | null,
  appearance: string,
): AppearanceBudget {
  const fixed = clipTokens(promptPrefix(race, cls)).length;
  const limit = Math.max(0, CLIP_CONTEXT - 2 - fixed);
  const used = clipTokens(appearance).length;
  const nWords = appearance.trim() ? appearance.trim().split(/\s+/).length : 0;
  const perWord = nWords > 0 ? Math.max(1, used / nWords) : 1.3;
  const left = limit - used;
  return {
    limit,
    used,
    left,
    over: left < 0,
    wordsLeft: left <= 0 ? 0 : Math.floor(left / perWord),
    wordsOver: left >= 0 ? 0 : Math.max(1, Math.ceil(-left / perWord)),
  };
}

/** Typing stops at the limit: a change is refused when it ends over the limit and adds tokens (older over-limit text stays and can shrink). */
export function acceptAppearance(
  race: string,
  cls: string | null,
  before: string,
  after: string,
): boolean {
  const { limit } = appearanceBudget(race, cls, '');
  const n = clipTokens(after).length;
  return n <= limit || n < clipTokens(before).length;
}
