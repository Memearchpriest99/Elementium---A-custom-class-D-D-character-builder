/**
 * The yardstick every class is measured against: a benchmark monster per level, a few shared assumptions
 * about the adventuring day, and the character-building rules all five models follow. These are inputs,
 * not results; change them here and every class moves together.
 */
export const LEVELS = [2, 5, 8, 11, 15, 18] as const;
export type Level = (typeof LEVELS)[number];

/** The level Elementium gains Blast (Advanced Bender). Group (area) comparisons only count from here: before it, nothing of the class is an area effect. */
export const AREA_LEVEL = 5;
/** Whether a level is held to the targets for this many creatures (group scenarios start at AREA_LEVEL). */
export const countsFor = (level: number, targets: number) => targets <= 1 || level >= AREA_LEVEL;

/** Proficiency bonus by level (same table for every 5e class). */
export const profAt = (level: number) => 2 + Math.floor((level - 1) / 4);

/**
 * Benchmark target at CR roughly equal to the character level (DMG "monster statistics by challenge rating":
 * AC 13/15/16/17/18/19). Save bonus is the monster's proficiency bonus plus a typical +2 ability modifier.
 * An AC offset shifts every target (e.g. +2 for armoured enemies, -2 for soft ones).
 */
const MONSTER_AC: Record<number, number> = { 2: 13, 5: 15, 8: 16, 11: 17, 15: 18, 18: 19 };
export interface Target {
  ac: number;
  saveBonus: number;
}
export const targetAt = (level: number, acOffset = 0): Target => ({
  ac: (MONSTER_AC[level] ?? 17) + acOffset,
  saveBonus: profAt(level) + 2,
});

/**
 * The adventuring day (DMG: 6 to 8 encounters, 2 short rests). Six encounters of three rounds, with the
 * two short rests after encounters 2 and 4, so there are three short-rest "windows" of six rounds each.
 */
export const DAY = { encounters: 6, rounds: 3, shortRests: 2 } as const;
export const DAY_ROUNDS = DAY.encounters * DAY.rounds;
export const WINDOWS = DAY.shortRests + 1;
export const ROUNDS_PER_WINDOW = DAY_ROUNDS / WINDOWS;

/** Share of a caster's slots spent on damage over the day; the rest goes to utility, defence and control. */
export const CASTER_DAMAGE_SLOT_SHARE = 0.75;

/**
 * Pre-generated ability scores for every class: the main ability starts at 16 (point buy 15 plus 1), takes
 * +2 at level 4 and +2 at level 8 (cap 20), and every later ASI goes to Constitution, never a feat.
 * "Unoptimised" means no feats, no multiclassing, no magic items and no positioning tricks.
 */
export const mainModAt = (level: number) => (level >= 8 ? 5 : level >= 4 ? 4 : 3);

/** The questions we ask of each class. All numbers are expected damage per round against `Target`s. */
export interface Scenario {
  level: number;
  /** creatures the area effects can hit; single-target attacks always hit one */
  targets: number;
  acOffset: number;
  /** Sensitivity: share of a full caster's slots spent on damage over the day (default `CASTER_DAMAGE_SLOT_SHARE`). */
  slotShare?: number;
  /** Sensitivity: weapons and focuses with a +1/+2/+3 magic bonus (`itemBonus`). Off by default; Elementium has no item scaling. */
  items?: boolean;
  /** Sensitivity: most Blasts one Action of Elemental Bending can include. The class allows one (the default); Infinity is the old one-per-use reading. */
  blastCap?: number;
}
/** DMG-style magic item progression: +1 from level 5, +2 from level 11, +3 from level 17. */
export const itemBonus = (s: Scenario) =>
  !s.items ? 0 : s.level >= 17 ? 3 : s.level >= 11 ? 2 : s.level >= 5 ? 1 : 0;
export interface ClassResult {
  /** Round 1 with every resource available: the best single round. */
  burst: number;
  /** Average per round over the first three rounds of a fight, spending resources freely. */
  nova: number;
  /** Average per round across the whole adventuring day, with the day's resources spread over it. */
  sustained: number;
  /** Per round with no resources at all (cantrip, basic attacks, free bolts). */
  atWill: number;
}
export type ClassModel = (s: Scenario) => ClassResult;
