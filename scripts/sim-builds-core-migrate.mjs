// One-time (and idempotent) migration of the v2 build JSON to the core-engine redesign (docs/sim-findings/v2-core-fixes.md).
// Run: node scripts/sim-builds-core-migrate.mjs [--check]   (then pnpm prettier --write src/sim/v2/builds)
// Run it again after any generator (scripts/sim-builds-*.mjs) rewrote a builds file: the generators still write the old form.
//
// 1. Survivability that is a share of the damage taken is a proportional `cut`, not damage prevented. Every top-level term of a
//    feature's `per.survivability` that is a product with exactly one factor `incoming` (the other factors free of `incoming`,
//    `hitsTaken`, `acValue`, `min`/`max`) moves to `cut` as the product without `incoming`; a term that is a product with exactly
//    one factor `acValue` moves to `cut` with `acCut` in its place (an AC bonus). Negative terms (Reckless Attack) and every
//    other term stay in `survivability` (absolute damage prevented, restored or absorbed).
// 2. Riders that need a weapon Attack get `needs: 'attack'` (NEEDS_ATTACK): they apply only on rounds where the action is the
//    weapon Attack, not on a round the action went to a spell.
// 3. A spell listed twice at one spell level keeps one entry (the always-available one when a window form and a plain name clash).
// 4. `--check` only reports what would change (the test `migration is idempotent` uses `migrate`).
import fs from 'node:fs';
import path from 'node:path';

const dir = path.join(import.meta.dirname, '..', 'src', 'sim', 'v2', 'builds');

/** Splits at top-level (depth 0) occurrences of the given operator characters, keeping each operator with the piece that follows it. */
function splitTop(expr, ops) {
  const out = [];
  let depth = 0;
  let cur = '';
  let op = '';
  for (let i = 0; i < expr.length; i++) {
    const ch = expr[i];
    if (ch === '(') depth++;
    if (ch === ')') depth--;
    if (depth === 0 && ops.includes(ch) && cur.trim() !== '' && !/[*/+\-<>=(,]\s*$/.test(cur)) {
      out.push({ op, text: cur.trim() });
      op = ch;
      cur = '';
    } else cur += ch;
  }
  out.push({ op, text: cur.trim() });
  return out;
}

const free = (t) => !/\b(incoming|hitsTaken|acValue)\b/.test(t);

/** @returns {{kept: string, cut: string[]}} */
export function splitSurvivability(expr) {
  const terms = splitTop(expr, '+-');
  const kept = [];
  const cut = [];
  for (const t of terms) {
    const sign = t.op;
    const factors = splitTop(t.text, '*/');
    const idx = factors.findIndex((f) => f.text === 'incoming');
    const acIdx = factors.findIndex((f) => f.text === 'acValue');
    const others = (skip) => factors.filter((_, i) => i !== skip);
    let moved;
    if (
      sign !== '-' &&
      idx >= 0 &&
      factors[idx].op !== '/' &&
      others(idx).every((f) => free(f.text))
    )
      moved = others(idx);
    else if (
      sign !== '-' &&
      acIdx >= 0 &&
      factors[acIdx].op !== '/' &&
      factors.filter((_, i) => i !== acIdx).every((f) => free(f.text))
    )
      moved = factors.map((f, i) => (i === acIdx ? { op: f.op, text: 'acCut' } : f));
    if (moved && moved.length > 0) {
      // rebuild the product; the first factor loses its operator, a leading "/" cannot happen (incoming first, "/ N" would be a division of 1)
      let s = '';
      moved.forEach((f, i) => {
        if (i === 0) s = f.op === '/' ? `1 / ${f.text}` : f.text;
        else s += ` ${f.op} ${f.text}`;
      });
      cut.push(s);
    } else kept.push((sign ? sign + ' ' : '') + t.text);
  }
  return { kept: kept.join(' ').trim(), cut };
}

/** Features that are a rider on a weapon Attack: Divine Strike, War Priest, Eldritch Strike, Improved Divine Smite. */
export const NEEDS_ATTACK = new Set([
  'Divine Strike',
  'War Priest',
  'Eldritch Strike',
  'Improved Divine Smite',
]);

/** Removes a spell listed twice at one level (the plain name wins over a from / until window). Returns the number removed. */
export function dedupeSpells(b) {
  let n = 0;
  for (const [key, refs] of Object.entries(b.spells ?? {})) {
    const nameOf = (r) => (typeof r === 'string' ? r : r.name).toLowerCase();
    const plain = new Set(refs.filter((r) => typeof r === 'string').map(nameOf));
    const seen = new Set();
    const out = [];
    for (const r of refs) {
      const k = nameOf(r);
      if (seen.has(k) || (typeof r !== 'string' && plain.has(k))) {
        n++;
        continue;
      }
      seen.add(k);
      out.push(r);
    }
    b.spells[key] = out;
  }
  return n;
}

/** Migrates one build in place; returns the number of features changed. */
export function migrateBuild(b) {
  let n = dedupeSpells(b);
  for (const f of b.features ?? []) {
    if (NEEDS_ATTACK.has(f.name) && f.needs === undefined) {
      f.needs = 'attack';
      n++;
    }
    const e = f.per?.survivability;
    if (e === undefined) continue;
    const { kept, cut } = splitSurvivability(e);
    if (cut.length === 0) continue;
    const add = cut.length === 1 ? cut[0] : cut.map((c) => `(${c})`).join(' + ');
    f.cut = f.cut === undefined ? add : `${f.cut} + ${add}`;
    if (kept === '') delete f.per.survivability;
    else f.per.survivability = kept.replace(/^\+\s*/, '');
    n++;
  }
  return n;
}

/** Spell overrides: the same split of `survivability` into `cut` (overrides files hold { spell: override }). */
export function migrateOverrides(file, write) {
  const all = JSON.parse(fs.readFileSync(file, 'utf8'));
  let n = 0;
  for (const ov of Object.values(all)) {
    if (ov.survivability === undefined) continue;
    const { kept, cut } = splitSurvivability(ov.survivability);
    if (cut.length === 0) continue;
    ov.cut =
      (cut.length === 1 ? cut[0] : cut.map((c) => '(' + c + ')').join(' + ')) +
      (ov.cut ? ' + ' + ov.cut : '');
    if (kept === '') delete ov.survivability;
    else ov.survivability = kept;
    n++;
  }
  if (n > 0 && write)
    fs.writeFileSync(file, JSON.stringify(all, null, 2) + String.fromCharCode(10));
  return n;
}

export function migrateFile(file, write) {
  const builds = JSON.parse(fs.readFileSync(file, 'utf8'));
  const n = builds.reduce((a, b) => a + migrateBuild(b), 0);
  if (n > 0 && write) fs.writeFileSync(file, JSON.stringify(builds, null, 2) + '\n');
  return n;
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(import.meta.filename)) {
  const write = !process.argv.includes('--check');
  let total = 0;
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.json'))) {
    const n = migrateFile(path.join(dir, f), write);
    total += n;
    if (n > 0) console.log(`${f}: ${n} features ${write ? 'migrated' : 'would change'}`);
  }
  const v2 = path.join(dir, '..');
  const overrideFiles = [path.join(v2, 'spellOverrides.json')];
  for (const f of fs
    .readdirSync(path.join(v2, 'spellOverrides'))
    .filter((x) => x.endsWith('.json')))
    overrideFiles.push(path.join(v2, 'spellOverrides', f));
  for (const f of overrideFiles) {
    const n = migrateOverrides(f, write);
    total += n;
    if (n > 0) console.log(path.basename(f) + ': ' + n + ' spell overrides migrated');
  }
  console.log(total === 0 ? 'nothing to migrate' : total + ' features and overrides');
}
