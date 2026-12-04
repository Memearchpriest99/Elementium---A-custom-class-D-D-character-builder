import { AXES6, type Axis6, type Scores } from './axes';
import { loadBuilds } from './builds';
import { evaluate, type EvalResult } from './evaluate';
import type { Build } from './spec';

/** Test helper (not part of the engine): the 118 builds and cached evaluations, so a suite scores each (build, level, targets) once. */
export const allBuilds: Build[] = loadBuilds();
export const buildById = (id: string): Build => {
  const b = allBuilds.find((x) => x.id === id);
  if (!b) throw new Error(`no build "${id}"`);
  return b;
};

const cache = new Map<string, EvalResult>();
export function evalCached(id: string, level: number, targets = 1): EvalResult {
  const key = `${id}|${level}|${targets}`;
  let r = cache.get(key);
  if (!r) {
    r = evaluate(buildById(id), { level, targets });
    cache.set(key, r);
  }
  return r;
}
export const scoreOf = (id: string, level: number, axis: Axis6, targets = 1): number =>
  evalCached(id, level, targets).scores[axis];

export const classNames = (): string[] => [...new Set(allBuilds.map((b) => b.class))];
const ofClass = (cls: string) => allBuilds.filter((b) => b.class === cls);

/** Best build of a class on an axis at a level. */
export const classBest = (cls: string, level: number, axis: Axis6) =>
  Math.max(...ofClass(cls).map((b) => scoreOf(b.id, level, axis)));
/** Mean of the builds of a class on an axis at a level. */
export const classMean = (cls: string, level: number, axis: Axis6) => {
  const bs = ofClass(cls);
  return bs.reduce((s, b) => s + scoreOf(b.id, level, axis), 0) / bs.length;
};
/** Classes ordered best first by a class statistic. */
export const classRank = (
  level: number,
  axis: Axis6,
  stat: (cls: string, level: number, axis: Axis6) => number = classMean,
): string[] =>
  classNames()
    .map((c) => [c, stat(c, level, axis)] as const)
    .sort((a, b) => b[1] - a[1])
    .map(([c]) => c);

export const allScores = (level: number): Record<string, Scores> =>
  Object.fromEntries(allBuilds.map((b) => [b.id, evalCached(b.id, level).scores]));
export { AXES6 };
