import fs from 'node:fs';
import path from 'node:path';
import { AXES6, AXIS6_LABEL, BAND, SCORE_LEVELS, inBand, type Axis6, type Scores } from './axes';
import { loadBuilds } from './builds';
import { evaluate } from './evaluate';
import type { Build } from './spec';

/**
 * The baseline of the six-axis model, per level and axis. The verdict baseline `mean` is the **class-weighted mean**: each of
 * the 13 classes counts once (the mean of its builds), so the number of subclasses of a class (Cleric 14, Artificer 4) and the
 * next book do not move it (docs/sim-findings/v2-audit.md). Information columns: `allMean` (every build equal), `phbMean`
 * (builds whose source is PHB, every build equal), `classMedian` (median of the 13 class means), `classMeans` (one row per
 * class) and `spread` (min and max of the class means). Targets: one enemy (the verdict).
 * `pnpm sim:baseline` writes `docs/reports/Baseline_Report.md` and `src/data/baseline.json` (the file the app radar reads).
 */
export interface BaselineData {
  levels: number[];
  axes: Axis6[];
  /** the verdict baseline: class-weighted mean */
  mean: Record<string, Scores>;
  allMean: Record<string, Scores>;
  phbMean: Record<string, Scores>;
  classMedian: Record<string, Scores>;
  classMeans: Record<string, Record<string, Scores>>;
  spread: Record<string, { min: Scores; max: Scores }>;
}

export type ScoreTable = Record<string, Record<string, Scores>>; // build id -> level -> scores

export function scoreAll(builds: Build[], targets = 1): ScoreTable {
  const out: ScoreTable = {};
  for (const b of builds) {
    out[b.id] = {};
    for (const level of SCORE_LEVELS)
      out[b.id]![String(level)] = evaluate(b, { level, targets }).scores;
  }
  return out;
}

const meanOf = (ids: string[], table: ScoreTable, level: number): Scores => {
  const out = {} as Scores;
  for (const a of AXES6)
    out[a] =
      ids.length === 0
        ? 0
        : ids.reduce((s, id) => s + table[id]![String(level)]![a], 0) / ids.length;
  return out;
};

const median = (xs: number[]) => {
  const v = [...xs].sort((a, b) => a - b);
  const m = v.length >> 1;
  return v.length === 0 ? 0 : v.length % 2 ? v[m]! : (v[m - 1]! + v[m]!) / 2;
};

export function computeBaseline(builds: Build[], table = scoreAll(builds)): BaselineData {
  const all = builds.map((b) => b.id);
  const phb = builds.filter((b) => b.source === 'PHB').map((b) => b.id);
  const classes = [...new Set(builds.map((b) => b.class))].sort();
  const idsOf = (c: string) => builds.filter((b) => b.class === c).map((b) => b.id);
  const mean: Record<string, Scores> = {};
  const allMean: Record<string, Scores> = {};
  const phbMean: Record<string, Scores> = {};
  const classMedian: Record<string, Scores> = {};
  const classMeans: Record<string, Record<string, Scores>> = {};
  const spread: BaselineData['spread'] = {};
  for (const c of classes) classMeans[c] = {};
  for (const level of SCORE_LEVELS) {
    const L = String(level);
    allMean[L] = meanOf(all, table, level);
    phbMean[L] = meanOf(phb, table, level);
    for (const c of classes) classMeans[c]![L] = meanOf(idsOf(c), table, level);
    const mk = (f: (xs: number[]) => number) => {
      const out = {} as Scores;
      for (const a of AXES6) out[a] = f(classes.map((c) => classMeans[c]![L]![a]));
      return out;
    };
    mean[L] = mk((xs) => xs.reduce((s, x) => s + x, 0) / xs.length);
    classMedian[L] = mk(median);
    spread[L] = { min: mk((xs) => Math.min(...xs)), max: mk((xs) => Math.max(...xs)) };
  }
  return {
    levels: [...SCORE_LEVELS],
    axes: [...AXES6],
    mean,
    allMean,
    phbMean,
    classMedian,
    classMeans,
    spread,
  };
}

/** build / baseline mean for one level and axis (0 when the mean is 0). */
export const ratio = (score: number, mean: number) => (mean > 0 ? score / mean : 0);

/** Levels at which a build is outside the band on at least one axis, against the given mean table. */
export function failures(id: string, table: ScoreTable, mean: Record<string, Scores>) {
  const out: { level: number; axis: Axis6; ratio: number }[] = [];
  for (const level of SCORE_LEVELS)
    for (const a of AXES6) {
      const m = mean[String(level)]![a];
      const r = ratio(table[id]![String(level)]![a], m);
      if (m > 0 && !inBand(r)) out.push({ level, axis: a, ratio: r });
    }
  return out;
}

const f1 = (x: number) => x.toFixed(1);

const scoreTable = (mean: Record<string, Scores>) => {
  const lines = [`| Level | ${AXES6.map((a) => AXIS6_LABEL[a]).join(' | ')} |`];
  lines.push(`|---|${AXES6.map(() => '---').join('|')}|`);
  for (const level of SCORE_LEVELS)
    lines.push(`| ${level} | ${AXES6.map((a) => f1(mean[String(level)]![a])).join(' | ')} |`);
  return lines;
};

export function baselineMarkdown(builds: Build[], table: ScoreTable, data: BaselineData): string {
  const lines: string[] = [];
  const nClasses = Object.keys(data.classMeans).length;
  lines.push('# Baseline report (six-axis model)', '');
  lines.push(
    `Generated by \`pnpm sim:baseline\` from \`src/sim/v2/builds/*.json\` (${builds.length} builds, one enemy). Never edit by hand. Damage, survivability, support and control are damage-equivalent per round of the day; mobility and utility are points (see docs/sim-v2.md). Band: ${BAND.lo}-${BAND.hi} of the mean. **The verdict baseline is the class-weighted mean** (each of the ${nClasses} classes counts once); the other tables are information.`,
    '',
  );
  lines.push(`## Verdict baseline: class-weighted mean (${nClasses} classes)`, '');
  lines.push(...scoreTable(data.mean), '');
  const sets: [string, Record<string, Scores>][] = [
    [`All builds, every build equal (${builds.length})`, data.allMean],
    [`PHB-only builds (${builds.filter((b) => b.source === 'PHB').length})`, data.phbMean],
    ['Median of the class means', data.classMedian],
  ];
  for (const [title, mean] of sets)
    lines.push(`## Information: ${title}`, '', ...scoreTable(mean), '');
  lines.push('## Spread of the class means (min / max per axis)', '');
  lines.push(`| Level | ${AXES6.map((a) => AXIS6_LABEL[a]).join(' | ')} |`);
  lines.push(`|---|${AXES6.map(() => '---').join('|')}|`);
  for (const level of SCORE_LEVELS) {
    const sp = data.spread[String(level)]!;
    lines.push(
      `| ${level} | ${AXES6.map((a) => `${f1(sp.min[a])} / ${f1(sp.max[a])}`).join(' | ')} |`,
    );
  }
  lines.push('');
  lines.push(
    '## Class means at levels 2, 5, 11 and 18 (the range Elementium is judged against)',
    '',
  );
  lines.push(`| Class | Level | ${AXES6.map((a) => AXIS6_LABEL[a]).join(' | ')} |`);
  lines.push(`|---|---|${AXES6.map(() => '---').join('|')}|`);
  for (const [c, byLevel] of Object.entries(data.classMeans))
    for (const level of [2, 5, 11, 18])
      lines.push(
        `| ${c} | ${level} | ${AXES6.map((a) => f1(byLevel[String(level)]![a])).join(' | ')} |`,
      );
  lines.push('');
  lines.push('## Builds against the verdict baseline (ratio, out of band marked *)', '');
  lines.push(`| Build | Level | ${AXES6.map((a) => AXIS6_LABEL[a]).join(' | ')} | Verdict |`);
  lines.push(`|---|---|${AXES6.map(() => '---').join('|')}|---|`);
  for (const b of builds) {
    const bad = failures(b.id, table, data.mean);
    for (const level of SCORE_LEVELS) {
      const cells = AXES6.map((a) => {
        const m = data.mean[String(level)]![a];
        const r = ratio(table[b.id]![String(level)]![a], m);
        return `${r.toFixed(2)}${m > 0 && !inBand(r) ? '*' : ''}`;
      });
      const here = bad.filter((x) => x.level === level).length;
      lines.push(`| ${b.id} | ${level} | ${cells.join(' | ')} | ${here === 0 ? 'pass' : 'fail'} |`);
    }
  }
  lines.push('');
  return lines.join('\n');
}

export const REPORT_PATH = path.join(
  import.meta.dirname,
  '..',
  '..',
  '..',
  'docs',
  'reports',
  'Baseline_Report.md',
);
export const DATA_PATH = path.join(import.meta.dirname, '..', '..', 'data', 'baseline.json');

/** Writes the report and the app data. Only call when `WRITE_REPORTS=1`: tests must not rewrite tracked files. */
export function writeBaseline(builds = loadBuilds()): BaselineData {
  const table = scoreAll(builds);
  const data = computeBaseline(builds, table);
  fs.writeFileSync(REPORT_PATH, baselineMarkdown(builds, table, data));
  fs.writeFileSync(DATA_PATH, JSON.stringify(data, null, 2) + '\n');
  return data;
}
