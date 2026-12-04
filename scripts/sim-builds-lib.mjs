// Shared helpers for the v2 build generators (scripts/sim-builds-<class>.mjs): gating a spell priority list by the class
// table (spells known / prepared per level, highest castable slot) and checking spell names against the class lists.
import fs from 'node:fs';
import path from 'node:path';

const SCORE = [2, 5, 8, 11, 15, 18];
const root = path.join(import.meta.dirname, '..');
export const buildsDir = path.join(root, 'src', 'sim', 'v2', 'builds');
const spells = JSON.parse(
  fs.readFileSync(path.join(root, 'src', 'data', '5e', 'spells.json'), 'utf8'),
);
const spellByName = new Map(spells.map((s) => [s.name.toLowerCase(), s]));

/**
 * picks: [{ n: name, lv: spell level, min?: first class level (Magical Secrets), any?: allowed outside the class list }]
 * in priority order. countAt(level) = spells the table lets the class know or prepare; maxSlotAt(level) = highest castable slot.
 * At every class level the first `countAt` usable picks (spell level <= max slot, min level reached) are the spells held.
 * Output: { "1": [name | { name, from, until }], ... } plus `free` picks (always prepared / granted, not counted).
 */
export function gate(picks, countAt, maxSlotAt, free = []) {
  const held = new Map(); // name -> levels held
  for (let L = 1; L <= 20; L++) {
    const usable = picks.filter((p) => p.lv <= maxSlotAt(L) && L >= (p.min ?? 1));
    for (const p of usable.slice(0, countAt(L))) {
      if (!held.has(p.n)) held.set(p.n, []);
      if (!held.get(p.n).includes(L)) held.get(p.n).push(L);
    }
  }
  const out = {};
  const add = (lv, ref) => ((out[lv] ??= []).push(ref), 0);
  const warn = [];
  for (const p of picks) {
    const ls = held.get(p.n);
    if (!ls) {
      warn.push(`${p.n}: never held`);
      continue;
    }
    const from = ls[0];
    // held again later after a gap (a last-priority pick that only re-enters when the table grows): keep the first run only, a
    // spell cannot be listed twice at one level and an open `until` would hold it through the gap
    let end = 0;
    while (end + 1 < ls.length && ls[end + 1] === ls[end] + 1) end++;
    const until = ls[end];
    if (end < ls.length - 1)
      warn.push(`${p.n}: held again after a gap (${ls.join(',')}), first run only`);
    const ref = {};
    if (from > 1) ref.from = from;
    if (until < 20) ref.until = until;
    add(p.lv, Object.keys(ref).length ? { name: p.n, ...ref } : p.n);
  }
  for (const f of free) add(f.lv, f.from > 1 ? { name: f.n, from: f.from } : f.n);
  return { spells: out, warn };
}

/** Warns about every listed spell that is not on the class list, the subclass list, or flagged `any`. */
export function checkLists(build, cls, sub, anyNames = []) {
  const bad = [];
  const ok = new Set(anyNames.map((n) => n.toLowerCase()));
  for (const [lv, list] of Object.entries(build.spells)) {
    for (const ref of list) {
      const name = typeof ref === 'string' ? ref : ref.name;
      const s = spellByName.get(name.toLowerCase());
      if (!s) {
        bad.push(`${name}: unknown`);
        continue;
      }
      if (String(s.level) !== lv) bad.push(`${name}: level ${s.level} listed under ${lv}`);
      const onList =
        (s.classes ?? []).includes(cls) ||
        (s.subclassLists ?? []).includes(`${cls}: ${sub}`) ||
        ok.has(name.toLowerCase());
      if (!onList) bad.push(`${name}: not on the ${cls}${sub ? ` / ${sub}` : ''} list`);
    }
  }
  return bad;
}

export function writeBuilds(file, builds) {
  fs.writeFileSync(path.join(buildsDir, file), JSON.stringify(builds, null, 2) + '\n');
}
