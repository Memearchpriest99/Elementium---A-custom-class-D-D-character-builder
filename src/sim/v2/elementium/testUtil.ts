import { SCORE_LEVELS } from '../axes';
import { evaluate } from '../evaluate';
import type { Build } from '../spec';

/** Evaluates a spell-free build at its level and 1 / 3 targets; every score must be finite. */
export function assertBuildNoSpells(build: Build, level: number): void {
  void SCORE_LEVELS;
  for (const targets of [1, 3])
    for (const [axis, v] of Object.entries(evaluate(build, { level, targets }).scores))
      if (!Number.isFinite(v)) throw new Error(`${build.id} L${level} ${axis} is ${v}`);
}
