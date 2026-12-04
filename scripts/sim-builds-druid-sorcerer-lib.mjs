// Shared helpers for the Druid / Sorcerer build generators (scripts/sim-builds-druid.mjs, sim-builds-sorcerer.mjs).
// Plain Node, no TypeScript: reads src/data/5e/spells.json directly.
import fs from 'node:fs';
import path from 'node:path';

const root = path.join(import.meta.dirname, '..');
const spellData = JSON.parse(fs.readFileSync(path.join(root, 'src/data/5e/spells.json'), 'utf8'));
const byName = new Map(spellData.map((s) => [s.name.toLowerCase(), s]));

/** Spell record by name (throws on a typo). */
export function spell(name) {
  const s = byName.get(name.toLowerCase());
  if (!s) throw new Error(`unknown spell "${name}"`);
  return s;
}
export const spellLevel = (name) => spell(name).level;

/** Main ability modifier of the standard build: 16 at level 1, +2 at 4 and +2 at 8 (cap 20). */
export const modAt = (level) => (level < 4 ? 3 : level < 8 ? 4 : 5);
export const profAt = (level) => 2 + Math.floor((level - 1) / 4);
/** Highest spell level of a full caster. */
export const maxSpellLevel = (level) => Math.min(9, Math.ceil(level / 2));

/** A step function from an array of per-level values (index 0 = level 1), collapsed to the changing levels. */
export function prog(values) {
  const out = [];
  values.forEach((v, i) => {
    if (out.length === 0 || out[out.length - 1].value !== v) out.push({ from: i + 1, value: v });
  });
  return out.length === 1 ? out[0].value : out;
}
export const perLevel = (fn) => prog(Array.from({ length: 20 }, (_, i) => fn(i + 1)));

/**
 * Spells picked in priority order, limited by `allowed(level)` (spells prepared or known). A spell whose level has no slot yet
 * waits; once picked it stays. Returns [{ name, from }]. `okLists` are class names whose list the spell may come from.
 * Free (always prepared) spells are added by the caller with their own `from`.
 */
export function plan(priority, allowed, okLists) {
  const chosen = new Map();
  for (const n of priority) {
    const s = spell(n);
    if (s.level < 1) throw new Error(`${n} is a cantrip; put it in the cantrip list`);
    if (!okLists.some((c) => s.classes.includes(c)))
      throw new Error(`${n} is not on the ${okLists.join('/')} list (${s.classes.join(', ')})`);
  }
  for (let level = 1; level <= 20; level++) {
    const room = allowed(level) - chosen.size;
    let added = 0;
    for (const n of priority) {
      if (added >= room) break;
      if (chosen.has(n)) continue;
      if (spellLevel(n) > maxSpellLevel(level)) continue;
      chosen.set(n, level);
      added++;
    }
  }
  return [...chosen].map(([name, from]) => ({ name, from }));
}

/** Spec `spells` record from picked and free spells (cantrips given separately in priority order). */
export function spellRecord(cantrips, picked, free = []) {
  const rec = {};
  rec['0'] = cantrips.map((c) => (typeof c === 'string' ? c : { name: c.name, from: c.from }));
  const all = [...picked, ...free];
  for (let l = 1; l <= 9; l++) {
    const here = all.filter((p) => spellLevel(p.name) === l);
    if (here.length === 0) continue;
    rec[String(l)] = here.map((p) => (p.from > 1 ? { name: p.name, from: p.from } : p.name));
  }
  return rec;
}

/** Writes a build file (repo-relative path) as 2-space JSON; run prettier afterwards. */
export function writeBuilds(file, builds) {
  fs.writeFileSync(path.join(root, file), JSON.stringify(builds, null, 2) + '\n');
}
