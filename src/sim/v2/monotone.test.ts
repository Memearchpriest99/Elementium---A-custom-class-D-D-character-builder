import { describe, expect, it } from 'vitest';
import type { Axis6 } from './axes';
import { evaluate } from './evaluate';
import { spellRefName, type Build } from './spec';
import { allBuilds } from './testSupport';

/**
 * Adding a listed spell or feature can never lower an axis: the engine picks, per axis, the best subset of the casts
 * (`bestSubset` in engine.ts). Removing any single listed spell or feature must not raise a score by more than 1%
 * (plus a small absolute slack for the points axes' rounding).
 */
const sample = allBuilds.filter((_, i) => i % 6 === 0).slice(0, 20);
const LEVEL = 11;
const TOL = 0.01;
/**
 * The four engine axes. Mobility and utility are sums of points (removing a cantrip shifts the next one into the known
 * slots, which is a list artefact, not an engine effect). Features that draw on a shared pool are left out: a pool is split
 * between the axes where its features have value (docs/sim-v2.md, "Pools"), so removing one feature hands its share to the
 * other axes by design. Features with a negative `cut` are costs (Reckless Attack), not options.
 */
const AXES: Axis6[] = ['damage', 'survivability', 'support', 'control'];

function without(b: Build, kind: 'spell' | 'feature', name: string): Build {
  if (kind === 'feature') return { ...b, features: b.features.filter((f) => f.name !== name) };
  const spells: Build['spells'] = {};
  for (const [lv, list] of Object.entries(b.spells))
    spells[lv] = list.filter((r) => spellRefName(r) !== name);
  return { ...b, spells };
}

describe('monotone in the listed spells and features', () => {
  it('samples 20 builds', () => expect(sample.length).toBe(20));
  for (const b of sample)
    it(`${b.id}: removing one spell or feature never raises an axis by more than 1%`, () => {
      const base = evaluate(b, { level: LEVEL }).scores;
      const names: ['spell' | 'feature', string][] = [
        ...new Set(Object.values(b.spells).flatMap((l) => l.map(spellRefName))),
      ].map((n) => ['spell', n] as ['spell', string]);
      for (const f of new Set(
        b.features
          .filter((x) => x.pool === undefined && !x.cut?.trim().startsWith('-'))
          .map((x) => x.name),
      ))
        names.push(['feature', f]);
      const bad: string[] = [];
      for (const [kind, name] of names) {
        const s = evaluate(without(b, kind, name), { level: LEVEL }).scores;
        for (const a of AXES)
          if (s[a] > base[a] * (1 + TOL) + 0.05)
            bad.push(`${kind} ${name} on ${a}: ${base[a].toFixed(2)} -> ${s[a].toFixed(2)}`);
      }
      expect(bad).toEqual([]);
    });
});
