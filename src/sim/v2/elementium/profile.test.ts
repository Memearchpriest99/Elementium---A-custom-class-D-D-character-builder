import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { loadGameData } from '../../../data';
import { AXES6 } from '../axes';
import { atLevel, elementiumBuilds } from './builds';
import { BASELINE, baselineAt, profileOf } from './profile';

const d = loadGameData();
const builds = elementiumBuilds(d);

/** Every local file the module graph of `entry` reaches (relative imports only, type-only imports included). */
function graph(entry: string): Map<string, string> {
  const files = new Map<string, string>();
  const stack = [entry];
  while (stack.length) {
    const f = stack.pop()!;
    if (files.has(f)) continue;
    const src = fs.readFileSync(f, 'utf8');
    files.set(f, src);
    for (const m of src.matchAll(/(?:from|import)\s+['"](\.[^'"]+)['"]/g)) {
      const base = path.resolve(path.dirname(f), m[1]!);
      const hit = ['', '.ts', '.json', '/index.ts']
        .map((e) => base + e)
        .find((p) => fs.existsSync(p) && fs.statSync(p).isFile());
      if (hit) stack.push(hit);
    }
  }
  return files;
}

describe('profileOf', () => {
  it('returns scores, ratios and baseline for the six axes', () => {
    const p = profileOf(atLevel(builds[0]!.character, 11), d);
    expect(p.level).toBe(11);
    for (const a of AXES6) {
      expect(Number.isFinite(p.scores[a])).toBe(true);
      expect(p.ratios[a]).toBeCloseTo(p.baseline[a] > 0 ? p.scores[a] / p.baseline[a] : 0, 9);
    }
  });
  it('interpolates the baseline linearly between scored levels and clamps outside', () => {
    const a = baselineAt(5);
    const b = baselineAt(8);
    const m = baselineAt(6.5);
    for (const x of AXES6) expect(m[x]).toBeCloseTo((a[x] + b[x]) / 2, 9);
    expect(baselineAt(1)).toEqual(baselineAt(2));
    expect(baselineAt(20)).toEqual(baselineAt(18));
    expect(BASELINE.levels).toEqual([2, 5, 8, 11, 15, 18]);
  });
  it('works at every level 1..20', () => {
    const c = builds.find((b) => b.id.startsWith('master-fire'))!.character;
    for (let l = 1; l <= 20; l++)
      expect(Object.values(profileOf(atLevel(c, l), d).scores).every(Number.isFinite)).toBe(true);
  });
  it('is fast: under 30 ms per level-20 profile (generous threshold 60 ms on the median)', () => {
    const c = builds.find((b) => b.id.startsWith('weaver-'))!.character;
    profileOf(c, d);
    const times: number[] = [];
    for (let i = 0; i < 15; i++) {
      const t = performance.now();
      profileOf(c, d);
      times.push(performance.now() - t);
    }
    times.sort((x, y) => x - y);
    expect(times[7]!).toBeLessThan(60);
  });
  it('its module graph has no Node built-ins and loads neither 5e spells nor class tables', () => {
    const files = graph(path.join(import.meta.dirname, 'profile.ts'));
    const offenders: string[] = [];
    for (const [f, raw] of files) {
      const src = raw.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
      if (/['"](?:node:)?(?:fs|path|os|child_process|url)['"]/.test(src) && !f.endsWith('.json'))
        offenders.push(`${f}: node built-in`);
      if (/5e\/(?:spells|classes)\.json/.test(src)) offenders.push(`${f}: 5e data`);
      if (/from\s+['"]\.\/data['"]|import\.meta\.dirname/.test(src))
        offenders.push(`${f}: node data module`);
    }
    expect(offenders).toEqual([]);
    expect(files.size).toBeGreaterThan(10);
  });
});
