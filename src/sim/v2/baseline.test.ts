import { describe, expect, it } from 'vitest';
import { AXES6, SCORE_LEVELS } from './axes';
import { baselineMarkdown, computeBaseline, scoreAll, writeBaseline } from './baseline';
import { loadBuilds } from './builds';

const builds = loadBuilds();
const table = scoreAll(builds);
const data = computeBaseline(builds, table);

describe('baseline', () => {
  it('has a mean for every scored level and axis, all finite and non-negative', () => {
    expect(data.levels).toEqual([...SCORE_LEVELS]);
    expect(data.axes).toEqual([...AXES6]);
    for (const level of SCORE_LEVELS)
      for (const a of AXES6) {
        for (const m of [data.mean, data.allMean, data.phbMean, data.classMedian]) {
          const v = m[String(level)]![a];
          expect(Number.isFinite(v)).toBe(true);
          expect(v).toBeGreaterThanOrEqual(0);
        }
      }
  });

  it('the verdict baseline is the class-weighted mean; allMean is the plain mean of the builds', () => {
    const lvl = 11;
    const L = String(lvl);
    const all = builds.reduce((s, b) => s + table[b.id]![L]!.damage, 0) / builds.length;
    expect(data.allMean[L]!.damage).toBeCloseTo(all, 9);
    const classes = [...new Set(builds.map((b) => b.class))];
    const perClass = classes.map((c) => {
      const of = builds.filter((b) => b.class === c);
      return of.reduce((s, b) => s + table[b.id]![L]!.damage, 0) / of.length;
    });
    expect(Object.keys(data.classMeans).sort()).toEqual([...classes].sort());
    expect(data.mean[L]!.damage).toBeCloseTo(
      perClass.reduce((a, b) => a + b, 0) / classes.length,
      9,
    );
    expect(data.spread[L]!.min.damage).toBeCloseTo(Math.min(...perClass), 9);
    expect(data.spread[L]!.max.damage).toBeCloseTo(Math.max(...perClass), 9);
    const sorted = [...perClass].sort((a, b) => a - b);
    expect(data.classMedian[L]!.damage).toBeCloseTo(sorted[(sorted.length - 1) / 2]!, 9);
  });

  it('renders a report that names every build', () => {
    const md = baselineMarkdown(builds, table, data);
    for (const b of builds) expect(md).toContain(b.id);
  });

  // Tests never write tracked files; `pnpm sim:baseline` sets WRITE_REPORTS=1 to refresh the report and the app data.
  it.runIf(process.env['WRITE_REPORTS'] === '1')(
    'writes the report and src/data/baseline.json',
    () => {
      const written = writeBaseline(builds);
      expect(written.levels).toEqual([...SCORE_LEVELS]);
    },
  );
});
