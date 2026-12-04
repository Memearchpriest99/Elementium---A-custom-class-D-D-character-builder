import { AXES6, type Axis6, type Scores } from './axes';

/**
 * Class-comparison verdict for the six-axis model (docs/sim-v2.md, "Verdict: class comparison").
 * Loosened rule (owner, 2026-11-22): it is fine for a build to rank in the top 3 or even first among the classes.
 * - Every axis: the score may be at or above the top class mean, but not more than CEILING (15%) above it.
 * - damage and survivability: the score must be at least FLOOR (0.8) of the class-weighted mean (no 1.2 ceiling).
 * - support, control, mobility and utility: the score must be at least the lowest class mean (no other floor).
 * - A score of exactly 0 is a soft warning (reported and counted, never a failure).
 * Pure functions, browser-safe.
 */

/** Axes with a floor at FLOOR x the class-weighted mean. */
export const FLOOR_AXES = ['damage', 'survivability'] as const satisfies readonly Axis6[];
/** Axes whose floor is the lowest class mean. */
export const SPAN_AXES = [
  'support',
  'control',
  'mobility',
  'utility',
] as const satisfies readonly Axis6[];

/** Floor of the damage and survivability axes, as a share of the class-weighted mean. */
export const FLOOR = 0.8;
/** Ceiling of every axis, as a multiple of the top class mean at the level. */
export const CEILING = 1.15;

/** Float tolerance for the edges. */
const EPS = 1e-9;

export interface ClassRef {
  name: string;
  value: number;
}

/** The per-class table of `src/data/baseline.json` (class -> level -> axes). */
export interface ClassMeansTable {
  classMeans: Record<string, Record<string, Scores>>;
}

export interface AxisVerdict {
  axis: Axis6;
  rule: 'floor' | 'span';
  score: number;
  /** class-weighted mean at this level */
  mean: number;
  /** score / mean (0 when the mean is 0) */
  ratio: number;
  /** lowest and highest class mean, with the class names */
  min: number;
  minClass: string;
  max: number;
  maxClass: string;
  /** the lowest passing score: FLOOR x mean (floor axes) or the lowest class mean (span axes) */
  floor: number;
  /** the highest passing score: CEILING x the top class mean */
  ceiling: number;
  /** number of classes compared */
  classes: number;
  /** 1 = at or above every class mean; rank - 1 = class means strictly above the score */
  rank: number;
  /** share of class means strictly below the score, 0-100 */
  percentile: number;
  /** where the score sits against the span of the class means (information) */
  position: 'below' | 'inside' | 'above';
  /** soft warning: the score is exactly 0 (not a failure) */
  zero: boolean;
  /** why it fails: under the floor or over the ceiling */
  fail?: 'floor' | 'ceiling';
  pass: boolean;
}

export interface LevelVerdict {
  axes: Record<Axis6, AxisVerdict>;
  pass: boolean;
  /** axes with a score of exactly 0 (soft warnings) */
  zeros: Axis6[];
}

export const isFloorAxis = (a: Axis6) => (FLOOR_AXES as readonly Axis6[]).includes(a);

export const median = (xs: number[]): number => {
  const v = [...xs].sort((a, b) => a - b);
  const m = v.length >> 1;
  return v.length === 0 ? 0 : v.length % 2 ? v[m]! : (v[m - 1]! + v[m]!) / 2;
};

/** The class means at one level, class -> axes. */
export function classScoresAt(table: ClassMeansTable, level: number): Record<string, Scores> {
  const out: Record<string, Scores> = {};
  for (const [c, byLevel] of Object.entries(table.classMeans)) out[c] = byLevel[String(level)]!;
  return out;
}

/** The class nearest below and nearest above a score (equal values count on both sides). */
export function nearestClasses(
  score: number,
  classes: ClassRef[],
): { below?: ClassRef; above?: ClassRef } {
  let below: ClassRef | undefined;
  let above: ClassRef | undefined;
  for (const c of classes) {
    if (c.value <= score && (!below || c.value > below.value)) below = c;
    if (c.value >= score && (!above || c.value < above.value)) above = c;
  }
  return { below, above };
}

/**
 * One axis at one level. `classes` are the class means on this axis; `mean` is the class-weighted mean.
 * Passes when floor <= score <= ceiling (see the file comment); a score of 0 is flagged `zero`.
 */
export function axisVerdict(
  axis: Axis6,
  score: number,
  mean: number,
  classes: ClassRef[],
): AxisVerdict {
  if (classes.length === 0) throw new Error('axisVerdict needs at least one class mean');
  const sorted = [...classes].sort((a, b) => a.value - b.value);
  const lo = sorted[0]!;
  const hi = sorted[sorted.length - 1]!;
  const n = classes.length;
  const position: AxisVerdict['position'] =
    score < lo.value - EPS ? 'below' : score > hi.value + EPS ? 'above' : 'inside';
  const ratio = mean > 0 ? score / mean : 0;
  const rule = isFloorAxis(axis) ? 'floor' : 'span';
  const floor = rule === 'floor' ? FLOOR * Math.max(0, mean) : lo.value;
  const ceiling = CEILING * hi.value;
  const fail: AxisVerdict['fail'] =
    score < floor - EPS ? 'floor' : score > ceiling + EPS ? 'ceiling' : undefined;
  return {
    axis,
    rule,
    score,
    mean,
    ratio,
    min: lo.value,
    minClass: lo.name,
    max: hi.value,
    maxClass: hi.name,
    floor,
    ceiling,
    classes: n,
    rank: 1 + classes.filter((c) => c.value > score + EPS).length,
    percentile: (100 * classes.filter((c) => c.value < score - EPS).length) / n,
    position,
    zero: Math.abs(score) <= EPS,
    ...(fail ? { fail } : {}),
    pass: fail === undefined,
  };
}

/** All six axes of one build at one level against the class means at that level. */
export function levelVerdict(
  scores: Scores,
  classScores: Record<string, Scores>,
  mean: Scores,
): LevelVerdict {
  const axes = {} as Record<Axis6, AxisVerdict>;
  for (const a of AXES6) {
    const classes = Object.entries(classScores).map(([name, s]) => ({ name, value: s[a] }));
    axes[a] = axisVerdict(a, scores[a], mean[a], classes);
  }
  return {
    axes,
    pass: AXES6.every((a) => axes[a].pass),
    zeros: AXES6.filter((a) => axes[a].zero),
  };
}

/** Axes that fail, with a short reason, for a report line. */
export function failReasons(v: Pick<LevelVerdict, 'axes'>): string[] {
  return AXES6.filter((a) => !v.axes[a].pass).map((a) => {
    const x = v.axes[a];
    if (x.fail === 'ceiling')
      return `${a} ${x.score.toFixed(1)} over the ceiling ${x.ceiling.toFixed(1)} (${CEILING} x top class ${x.maxClass} ${x.max.toFixed(1)})`;
    if (x.rule === 'floor')
      return `${a} ratio ${x.ratio.toFixed(2)} under the floor ${FLOOR} (score ${x.score.toFixed(1)}, mean ${x.mean.toFixed(1)})`;
    return `${a} ${x.score.toFixed(1)} below the bottom class (${x.minClass} ${x.min.toFixed(1)})`;
  });
}
