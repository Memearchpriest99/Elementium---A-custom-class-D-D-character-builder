import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { Option5eSchema, type Option5e } from '../../data/schemas';
import { allBuilds } from './testSupport';

/**
 * Names the build specs use for eldritch invocations, maneuvers, metamagic, infusions and elemental disciplines exist in
 * `src/data/5e/options.json` (docs/sim-data.md). Naming in a spec is sometimes informal, so the names that do not match are
 * listed in `docs/sim-findings/v2-core-fixes.md` and only a growth of the list fails.
 */
/** Informal names of the specs (5e.tools calls the 2014 discipline "Unbroken Air"). */
const KNOWN_UNMATCHED = ['discipline: Fist of Unbroken Air'];

const options: Option5e[] = JSON.parse(
  fs.readFileSync(path.join(import.meta.dirname, '..', '..', 'data', '5e', 'options.json'), 'utf8'),
).map((o: unknown) => Option5eSchema.parse(o));

const norm = (s: string) =>
  s
    .toLowerCase()
    .replace(/[\u2019']/g, "'")
    .replace(/\(.*?\)/g, '')
    .replace(/[^a-z0-9' ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
const byType = (re: RegExp) =>
  new Set(options.filter((o) => o.featureType.some((t) => re.test(t))).map((o) => norm(o.name)));
const INVOCATION = byType(/^EI$/);
const MANEUVER = byType(/^MV:B$/);
const METAMAGIC = byType(/^MM$/);
const INFUSION = byType(/^AI$/);
const DISCIPLINE = byType(/^ED$/);

/** The name a spec feature refers to, with the kind of option, for the features that stand for one. */
function referenced(): { build: string; kind: string; name: string; set: Set<string> }[] {
  const out: { build: string; kind: string; name: string; set: Set<string> }[] = [];
  for (const b of allBuilds)
    for (const f of b.features) {
      const src = f.source ?? '';
      if (/^Invocation:/i.test(f.name)) {
        const name = (src.split(/:| \(\d| \(Blade| \(Chain| \(Tome/)[0] ?? '').trim();
        out.push({ build: b.id, kind: 'invocation', name, set: INVOCATION });
      } else if (b.class === 'Sorcerer' && /Metamagic/i.test(src))
        out.push({ build: b.id, kind: 'metamagic', name: f.name, set: METAMAGIC });
      else if (b.class === 'Artificer' && /^Infusion/i.test(src))
        out.push({ build: b.id, kind: 'infusion', name: f.name, set: INFUSION });
      else if (b.class === 'Monk' && /discipline/i.test(src))
        out.push({ build: b.id, kind: 'discipline', name: f.name, set: DISCIPLINE });
    }
  return out;
}

/** Maneuvers a Battle Master spec names in a feature source text. */
function maneuverNames(): string[] {
  const found = new Set<string>();
  for (const b of allBuilds)
    for (const f of b.features)
      if (/maneuver/i.test(f.name + (f.source ?? '')))
        for (const m of MANEUVER) if (norm(f.source ?? '').includes(m)) found.add(m);
  return [...found];
}

describe('options.json against the build specs', () => {
  const refs = referenced();
  const unmatched = [
    ...new Set(refs.filter((r) => !r.set.has(norm(r.name))).map((r) => `${r.kind}: ${r.name}`)),
  ].sort();
  it('references invocations, metamagic, infusions and disciplines', () => {
    expect(refs.filter((r) => r.kind === 'invocation').length).toBeGreaterThan(10);
    expect(refs.filter((r) => r.kind === 'metamagic').length).toBeGreaterThan(0);
    expect(refs.filter((r) => r.kind === 'infusion').length).toBeGreaterThan(0);
    expect(refs.filter((r) => r.kind === 'discipline').length).toBeGreaterThan(0);
  });
  it('names the Battle Master maneuvers by their 2014 names', () => {
    expect(maneuverNames().length).toBeGreaterThan(3);
  });
  it('lists the informal names that match nothing (warn list, see v2-core-fixes.md)', () => {
    if (unmatched.length > 0)
      console.warn(`options.json: unmatched spec names: ${unmatched.join('; ')}`);
    expect(unmatched.filter((u) => !KNOWN_UNMATCHED.includes(u))).toEqual([]);
  });
});
