import type { Class5e, Spell5e } from '../../data/schemas';
import { mainModAt } from '../scenario';
import { class5e, spell5e } from './dataStore';
import { SCORE_LEVELS } from './axes';
import { cantripsAt, slotsAt } from './chassis';
import { at, spellRefName, type Build, type SpellRef } from './spec';

/**
 * The spell-list rules of a build (`assertBuild` enforces them, `docs/sim-v2.md` "Build rules"), checked at every scored level:
 *  (a) the non-cantrip spells active at a level (the `from` / `until` window of each reference) number at most the prepared
 *      or known count of the class table, not counting the free spells the subclass grants (domain, oath, circle, Artillerist
 *      spells); a class with no table count (no caster) has none; Mystic Arcanum (levels 6-9 of a pact build) is outside the
 *      count. The cantrips listed number at least the cantrips known of the table (a longer list is a priority order whose
 *      tail never counts), and free subclass cantrips go under "0x".
 *  (b) no spell is listed twice at one level.
 *  (c) every spell is on the class list of the casting class or on the list of the subclass (`classes`, `subclassLists`
 *      of the snapshot); a Bard's Magical Secrets (a reference with `from` 6 or more) may come from any list.
 * Returns one message per violation (empty when the build obeys the rules).
 */
const active = (r: SpellRef, level: number) =>
  typeof r === 'string' || ((r.from ?? 1) <= level && (r.until ?? 99) >= level);

const normSubclass = (n: string) =>
  n
    .toLowerCase()
    .replace(/\(.*?\)/g, '')
    .replace(
      /^(?:school of|path of the|path of|college of|circle of the|circle of|way of the|way of|oath of the|oath of|the)\s+/,
      '',
    )
    .replace(/\s*(?:domain|magic|sorcery|bloodline)$/, '')
    .trim();
const sameSubclass = (a: string, b: string) => {
  const x = normSubclass(a);
  const y = normSubclass(b);
  // whole words only: "light" is not inside "twilight" (the Light list was read as the Twilight domain spells)
  const word = (long: string, short: string) =>
    (' ' + long.replace(/[^a-z]+/g, ' ') + ' ').includes(
      ' ' + short.replace(/[^a-z]+/g, ' ') + ' ',
    );
  return x === y || word(x, y) || word(y, x);
};
const findSubclass = (cls: Class5e, name: string) =>
  cls.subclasses.find((s) => sameSubclass(s.name, name));

/**
 * Names (lower case) of the spells a subclass adds: with `free` the ones it hands out for free (the `prepared`, `known` and `innate`
 * entries of its additional spells: domain, oath, circle and Artillerist spells), without it every entry including `expanded`
 * (extra choices on the spell list of a Warlock or Sorcerer).
 */
export function freeSubclassSpells(cls: Class5e, subclassName: string, free = true): Set<string> {
  const out = new Set<string>();
  const sub = findSubclass(cls, subclassName);
  const walk = (x: unknown): void => {
    if (typeof x === 'string') {
      if (!x.includes('=')) out.add(x.toLowerCase().replace(/\|.*$/, ''));
    } else if (Array.isArray(x)) x.forEach(walk);
    else if (x && typeof x === 'object') Object.values(x).forEach(walk);
  };
  if (sub)
    for (const a of sub.additionalSpells ?? [])
      for (const key of free
        ? (['prepared', 'known', 'innate'] as const)
        : (['prepared', 'known', 'innate', 'expanded'] as const))
        if ((a as Record<string, unknown>)[key]) walk((a as Record<string, unknown>)[key]);
  return out;
}

const subclassMatches = (list: string, cls: string, subclass: string) =>
  list.startsWith(cls + ':') && sameSubclass(list.slice(cls.length + 1), subclass);

/** The count of non-cantrip spells the class table allows at a level (Infinity when the class table has no limit to check). */
export function spellBudget(build: Build, level: number): number {
  const casting = build.resources.casting;
  if (!casting) return 0;
  const cls = class5e(build.class);
  const sub = findSubclass(cls, build.subclass);
  const mod = at(build.chassis.mod, level, mainModAt(level));
  const castMod =
    build.chassis.castMod !== undefined
      ? at(build.chassis.castMod, level)
      : casting.ability === build.chassis.mainAbility
        ? mod
        : 2;
  if (cls.preparedSpells) {
    const half = /level \/ 2/.test(cls.preparedSpells);
    return Math.max(1, (half ? Math.floor(level / 2) : level) + castMod);
  }
  const known = cls.spellsKnownProgression ?? sub?.spellsKnownProgression;
  if (known) return known[level - 1] ?? 0;
  return Infinity;
}

/**
 * Builds that still list more spells than the class table allows (rule (a)); known and reported, not fixed. Empty since the Wizard
 * generator plans the prepared list per level (`planSpells`). `rules.test.ts` fails when a build is missing here that violates, or
 * listed here that no longer does, so the list can only shrink. Rules (b), (c) and the cantrip count have no exemptions.
 */
export const COUNT_EXEMPT: Record<string, string> = {};

export const COUNT_MESSAGE = /spells listed but the class table allows/;

/** `strict`: report the exempt count violations too (the test that keeps the exemption list honest). */
export function spellRuleViolations(build: Build, strict = false): string[] {
  const out: string[] = [];
  const casting = build.resources.casting;
  if (!casting) return out;
  const cls = class5e(build.class);
  const listClass = casting.class;
  const free = freeSubclassSpells(cls, build.subclass);
  const added = freeSubclassSpells(cls, build.subclass, false);
  const spellOf = (name: string): Spell5e | undefined => {
    try {
      return spell5e(name);
    } catch {
      return undefined; // reported by the name check of assertBuild
    }
  };
  // (b) and (c)
  for (const [key, refs] of Object.entries(build.spells)) {
    const seen = new Set<string>();
    for (const r of refs) {
      const name = spellRefName(r);
      const lower = name.toLowerCase();
      if (seen.has(lower)) out.push(`spell "${name}" is listed twice under "${key}"`);
      seen.add(lower);
      const s = spellOf(name);
      if (!s) continue;
      const magicalSecrets = build.class === 'Bard' && typeof r !== 'string' && (r.from ?? 1) >= 6;
      const onList =
        s.classes.includes(listClass) ||
        s.classes.includes(build.class) ||
        s.subclassLists.some((l) => subclassMatches(l, build.class, build.subclass)) ||
        added.has(lower);
      if (!onList && !magicalSecrets)
        out.push(
          `spell "${name}" is not on the ${listClass} list nor on the ${build.subclass} list`,
        );
    }
  }
  // the same spell under two levels
  const all = new Map<string, string>();
  for (const [key, refs] of Object.entries(build.spells))
    for (const r of refs) {
      const n = spellRefName(r).toLowerCase();
      const prev = all.get(n);
      if (prev !== undefined && prev !== key && prev[0] !== key[0])
        out.push(`spell "${spellRefName(r)}" is listed under "${prev}" and "${key}"`);
      all.set(n, key);
    }
  // (a) counts at every scored level
  for (const level of SCORE_LEVELS) {
    const budget = spellBudget(build, level);
    const names = new Set<string>();
    const maxSlot = slotsAt(casting.progression, level).slots.length;
    for (const [key, refs] of Object.entries(build.spells)) {
      if (!/^[1-9]$/.test(key)) continue;
      if (casting.progression === 'pact' && Number(key) >= 6) continue; // Mystic Arcanum
      // a spell above the highest slot of the level cannot be cast yet and is never played: it does not count
      if (Number(key) > maxSlot) continue;
      for (const r of refs) if (active(r, level)) names.add(spellRefName(r).toLowerCase());
    }
    const counted = [...names].filter((n) => !free.has(n)).length;
    if (counted > budget)
      out.push(`level ${level}: ${counted} spells listed but the class table allows ${budget}`);
    const cantrips = (build.spells['0'] ?? []).filter((r) => active(r, level)).length;
    const want = cantripsAt(casting, level);
    if (cantrips < want)
      out.push(`level ${level}: ${cantrips} cantrips listed but the class table gives ${want}`);
  }
  const found = [...new Set(out)];
  return strict || COUNT_EXEMPT[build.id] === undefined
    ? found
    : found.filter((m) => !COUNT_MESSAGE.test(m));
}
