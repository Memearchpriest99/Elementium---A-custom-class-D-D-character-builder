import type { Character } from '../../../core/character/character';
import type { GameData } from '../../../core/character/derived';
import { loadGameData } from '../../../data';
import baselineJson from '../../../data/baseline.json';
import { AXES6, type Axis6, type Scores } from '../axes';
import { evaluate } from '../evaluate';
import { compileCharacter } from './compile';

/** The six axes and their labels, for the UI (which may import only this file from src/sim). */
export { AXES6, AXIS6_LABEL, type Axis6 } from '../axes';

/**
 * Browser-safe API for the app's radar chart: the six-axis profile of a character against the baseline.
 * The module graph has no Node built-ins and loads neither the 5e spells nor the class tables (a test scans for both).
 */
export interface BaselineJson {
  levels: number[];
  /** the verdict baseline: class-weighted mean (each class counts once) */
  mean: Record<string, Scores>;
  /** information columns (docs/sim-v2.md): every build equal, PHB builds, median of the class means */
  allMean?: Record<string, Scores>;
  phbMean: Record<string, Scores>;
  classMedian?: Record<string, Scores>;
}
export const BASELINE: BaselineJson = baselineJson as unknown as BaselineJson;

export interface Profile {
  level: number;
  scores: Record<Axis6, number>;
  ratios: Record<Axis6, number>;
  baseline: Record<Axis6, number>;
}

/** Baseline mean at any level 1-20: linear between the scored levels, clamped outside them. */
export function baselineAt(
  level: number,
  which: 'mean' | 'allMean' | 'phbMean' | 'classMedian' = 'mean',
  data: BaselineJson = BASELINE,
): Scores {
  const table = data[which] ?? data.mean;
  const levels = [...data.levels].sort((a, b) => a - b);
  const lo = levels[0]!;
  const hi = levels[levels.length - 1]!;
  const L = Math.min(hi, Math.max(lo, level));
  const below = [...levels].reverse().find((l) => l <= L)!;
  const above = levels.find((l) => l >= L)!;
  const t = above === below ? 0 : (L - below) / (above - below);
  const out = {} as Scores;
  for (const a of AXES6)
    out[a] = table[String(below)]![a] + (table[String(above)]![a] - table[String(below)]![a]) * t;
  return out;
}

let cached: GameData | undefined;
const gameData = () => (cached ??= loadGameData());

export function profileOf(
  c: Character,
  data?: GameData,
  baseline: BaselineJson = BASELINE,
): Profile {
  const d = data ?? gameData();
  const build = compileCharacter(c, d);
  const scores = evaluate(build, { level: c.level }).scores;
  const base = baselineAt(c.level, 'mean', baseline);
  const ratios = {} as Record<Axis6, number>;
  for (const a of AXES6) ratios[a] = base[a] > 0 ? scores[a] / base[a] : 0;
  return { level: c.level, scores, ratios, baseline: base };
}
