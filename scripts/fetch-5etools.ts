/**
 * Builds the bundled 5e.tools snapshot in src/data/5e/.
 *
 *   node scripts/fetch-5etools.ts            # download from the 2014.5e.tools source repository
 *   node scripts/fetch-5etools.ts <dir>      # use already-downloaded races/backgrounds/feats/items-base .json
 *
 * Run manually; the app never touches the network. Output is flattened and tag-stripped so the
 * app only needs plain JSON (validated by src/data/schemas.ts).
 * 5e.tools content is third-party material: keep the snapshot for personal use only.
 */
import fs from 'node:fs';
import path from 'node:path';

// Source repository of https://2014.5e.tools (2014 rules only). The site itself blocks scripted access
// (Cloudflare), so the data is pulled from its public GitHub repository instead.
const BASE = 'https://raw.githubusercontent.com/5etools-mirror-3/5etools-2014-src/main/data';
const OUT = path.resolve(import.meta.dirname, '../src/data/5e');
/** The 2014 repository has no 2024 content; this only drops Unearthed Arcana and the Plane Shift PDFs. */
const EXCLUDED_SOURCES = new Set(['AU', 'UA', 'PSA', 'PSD', 'PSI', 'PSK', 'PSX', 'PSZ']);
const ABILITIES = ['str', 'dex', 'con', 'int', 'wis', 'cha'] as const;

type Json = any; // eslint-disable-line @typescript-eslint/no-explicit-any

async function load(name: string, dir?: string): Promise<Json> {
  if (dir) return JSON.parse(fs.readFileSync(path.join(dir, `${name}.json`), 'utf8'));
  const res = await fetch(`${BASE}/${name}.json`);
  if (!res.ok) throw new Error(`${name}.json: HTTP ${res.status}`);
  return res.json();
}

// ---------- text helpers ----------
export function stripTags(s: string): string {
  return s
    .replace(/\{@h\}/g, 'Hit: ')
    .replace(/\{@[a-zA-Z0-9]+(?: ([^}|]*))?[^}]*\}/g, (_m, a) => a ?? '')
    .replace(/\s+/g, ' ')
    .trim();
}
function textOf(e: Json): string {
  if (e == null) return '';
  if (typeof e === 'string') return stripTags(e);
  if (Array.isArray(e)) return e.map(textOf).filter(Boolean).join('\n');
  switch (e.type) {
    case 'list':
      return (e.items ?? [])
        .map(
          (i: Json) =>
            '• ' +
            (typeof i === 'string'
              ? stripTags(i)
              : i.name
                ? `${stripTags(i.name)} ${textOf(i.entry ?? i.entries)}`
                : textOf(i)),
        )
        .join('\n');
    case 'table':
      return '';
    case 'item':
      return `${stripTags(e.name ?? '')} ${textOf(e.entry ?? e.entries)}`.trim();
    default:
      return textOf(e.entries ?? e.entry ?? '');
  }
}
interface Trait {
  name: string;
  text: string;
}
function traitsOf(entries: Json[] | undefined): Trait[] {
  const out: Trait[] = [];
  for (const e of entries ?? []) {
    if (typeof e === 'string') out.push({ name: '', text: stripTags(e) });
    else if (e.name) out.push({ name: stripTags(e.name), text: textOf(e.entries ?? e.entry) });
    else out.push({ name: '', text: textOf(e) });
  }
  return out.filter((t) => t.text);
}

// ---------- shared shapes ----------
interface ChooseAbility {
  from: string[];
  count: number;
  amount: number;
}
interface AbilityOption {
  fixed: Record<string, number>;
  choose: ChooseAbility[];
}
function abilityOptions(raw: Json[] | undefined): AbilityOption[] {
  return (raw ?? []).map((o) => {
    const fixed: Record<string, number> = {};
    for (const a of ABILITIES) if (typeof o[a] === 'number') fixed[a] = o[a];
    const ch = o.choose;
    const choose = ch
      ? [{ from: ch.from ?? [...ABILITIES], count: ch.count ?? 1, amount: ch.amount ?? 1 }]
      : [];
    return { fixed, choose };
  });
}
function combineAbilities(a: AbilityOption[], b: AbilityOption[]): AbilityOption[] {
  if (!a.length) return b;
  if (!b.length) return a;
  return a.flatMap((x) =>
    b.map((y) => {
      const fixed = { ...x.fixed };
      for (const [k, v] of Object.entries(y.fixed)) fixed[k] = (fixed[k] ?? 0) + v;
      return { fixed, choose: [...x.choose, ...y.choose] };
    }),
  );
}
interface Skills {
  fixed: string[];
  any: number;
  choose?: { from: string[]; count: number };
}
function skillsOf(raw: Json[] | undefined): Skills {
  const o = raw?.[0] ?? {};
  const fixed = Object.keys(o).filter((k) => o[k] === true);
  return {
    fixed,
    any: typeof o.any === 'number' ? o.any : 0,
    ...(o.choose ? { choose: { from: o.choose.from ?? [], count: o.choose.count ?? 1 } } : {}),
  };
}
interface Languages {
  fixed: string[];
  standard: number;
  any: number;
  choose: { from: string[] | null; count: number } | null;
  assumed: boolean;
}
const LANG_KEYS_SKIPPED = new Set(['other', 'anyStandard', 'any', 'choose']);
/**
 * Structured languages. `other: true` marks a race-specific language whose name is only in the race's
 * Languages text ("You can speak, read, and write Common, Aarakocra, and Auran."), so it is read from there.
 * `standard` picks come from the 8 standard languages, `any` from every language.
 */
function languagesOf(raw: Json[] | undefined, text = ''): Languages {
  const o = raw?.[0] ?? {};
  const fixed = Object.keys(o).filter((k) => o[k] === true && !LANG_KEYS_SKIPPED.has(k));
  let extraAny = 0;
  if (o.other) {
    const m = /read,? and write (.+?)(?:\.|$)/i.exec(text);
    const names = m
      ? m[1]!
          .split(/,\s*(?:and\s+)?|\s+and\s+/)
          .map((n) => n.trim().toLowerCase())
          .filter(Boolean)
      : [];
    for (const n of names.length ? names : ['racial language']) {
      // "...and one other language of your choice" (only when the data has no pick count of its own)
      if (/language|your choice/.test(n)) extraAny = o.anyStandard || o.any ? 0 : 1;
      else if (!fixed.includes(n)) fixed.push(n);
    }
  }
  let choose: Languages['choose'] = null;
  if (o.choose) {
    const from: string[] = o.choose.from ?? [];
    choose = { from: from.includes('other') ? null : from, count: o.choose.count ?? 1 };
  }
  return {
    fixed,
    standard: o.anyStandard ?? 0,
    any: (o.any ?? 0) + extraAny,
    choose,
    assumed: false,
  };
}
const withCommon = (l: Languages): Languages =>
  l.fixed.includes('common') ? l : { ...l, fixed: ['common', ...l.fixed] };
/** "You can speak, read, and write Auran." becomes "...Common and Auran." when Common is not mentioned. */
const commonInText = (t: { name: string; text: string }) =>
  /^Languages?$/i.test(t.name) && /read,? and write/i.test(t.text) && !/common/i.test(t.text)
    ? { ...t, text: t.text.replace(/(read,? and write )/i, '$1Common, ') }
    : t;
const languageText = (entries: Json[] | undefined) => {
  const e = (entries ?? []).find(
    (x) => typeof x === 'object' && /^Languages?$/i.test(x.name ?? ''),
  );
  return e ? textOf(e.entries ?? e.entry) : '';
};

const slug = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
const allowed = (src: string) => !EXCLUDED_SOURCES.has(src);

/** Resolve `_copy` by overlaying the entry on its base (the `_mod` rewrites are ignored). */
function resolveCopies(list: Json[], key = (x: Json): string => `${x.name}|${x.source}`): Json[] {
  const byKey = new Map(list.map((x) => [key(x), x]));
  const resolve = (x: Json, depth = 0): Json => {
    if (!x._copy || depth > 5) return x;
    const base = byKey.get(`${x._copy.name}|${x._copy.source}`);
    if (!base) return x;
    const { _copy, _mod, ...own } = x;
    void _copy;
    void _mod;
    return { ...resolve(base, depth + 1), ...own };
  };
  return list.map((x) => resolve(x));
}

// ---------- races ----------
function speedOf(s: Json): number {
  return typeof s === 'number' ? s : (s?.walk ?? 30);
}
function buildRaces(raw: Json) {
  const races = resolveCopies(raw.race).filter((r) => allowed(r.source));
  const subs = resolveCopies(raw.subrace, (x) => `${x.name}|${x.source}|${x.raceName}`).filter(
    (s) => allowed(s.source),
  );
  const out: Json[] = [];
  for (const r of races) {
    const mine = subs.filter((s) => s.raceName === r.name && s.raceSource === r.source);
    const variants: (Json | null)[] = mine.length ? mine : [null];
    for (const s of variants) {
      const name = s?.name ? (r.name.includes(s.name) ? r.name : `${r.name} (${s.name})`) : r.name;
      const feats = s?.feats ?? r.feats;
      const skills = skillsOf(s?.skillProficiencies ?? r.skillProficiencies);
      out.push({
        id: `${slug(name)}--${r.source.toLowerCase()}`,
        name,
        raceName: r.name,
        subraceName: s?.name ?? null,
        source: s?.source ?? r.source,
        size: r.size ?? ['M'],
        speed: speedOf(s?.speed ?? r.speed),
        darkvision: s?.darkvision ?? r.darkvision ?? 0,
        abilityOptions: combineAbilities(abilityOptions(r.ability), abilityOptions(s?.ability)),
        skills,
        // Monsters-of-the-Multiverse style races carry no language data: Common plus one language of choice (see withCommon)
        // Every race speaks Common (house rule), even the DMG / Out of the Abyss ones whose text omits it
        languages: withCommon(
          (s?.languageProficiencies ?? r.languageProficiencies)
            ? languagesOf(
                s?.languageProficiencies ?? r.languageProficiencies,
                languageText(s?.entries) || languageText(r.entries),
              )
            : ({
                fixed: ['common'],
                standard: 0,
                any: 1,
                choose: null,
                assumed: true,
              } as Languages),
        ),
        featCount: feats
          ? feats.reduce((n: number, f: Json) => n + (f.any ?? f.anyFromCategory?.count ?? 1), 0)
          : 0,
        traits: [...traitsOf(r.entries), ...traitsOf(s?.entries)]
          .filter((t) => !/^(Age|Size|Alignment)$/.test(t.name))
          .map(commonInText),
      });
    }
  }
  const seen = new Set<string>();
  return out
    .filter((r) => !seen.has(r.id) && seen.add(r.id))
    .sort((a, b) => a.name.localeCompare(b.name));
}

// ---------- backgrounds ----------
function buildBackgrounds(raw: Json) {
  return resolveCopies(raw.background)
    .filter((b) => allowed(b.source) && !b.edition?.toString().includes('one'))
    .map((b) => {
      const entries: Json[] = b.entries ?? [];
      const feat = entries.find((e) => typeof e === 'object' && /^Feature:/.test(e.name ?? ''));
      const list = entries.find((e) => e.type === 'list');
      const eq = list?.items?.find((i: Json) => /Equipment/i.test(i.name ?? ''));
      const toolsRaw = b.toolProficiencies?.[0] ?? {};
      const tools = Object.entries(toolsRaw).map(([k, v]) =>
        v === true ? k : `${k} ×${String(v)}`,
      );
      return {
        id: `${slug(b.name)}--${b.source.toLowerCase()}`,
        name: b.name,
        source: b.source,
        skills: skillsOf(b.skillProficiencies),
        tools,
        languages: languagesOf(b.languageProficiencies, languageText(b.entries)),
        equipment: eq ? textOf(eq.entry) : '',
        feature: feat
          ? { name: stripTags(feat.name.replace(/^Feature:\s*/, '')), text: textOf(feat.entries) }
          : null,
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name));
}

// ---------- feats ----------
const PREREQ_PROF_KEYS = ['armor', 'weapon', 'weaponGroup'];
function prereqOf(p: Json) {
  const ability = (p.ability ?? []).map((o: Json) => {
    const r: Record<string, number> = {};
    for (const a of ABILITIES) if (typeof o[a] === 'number') r[a] = o[a];
    return r;
  });
  const prof = (p.proficiency ?? []).map((o: Json) => {
    const k = PREREQ_PROF_KEYS.find((x) => o[x]);
    return k ? { [k]: String(o[k]) } : {};
  });
  const unverified: string[] = [];
  for (const k of [
    'other',
    'otherSummary',
    'feature',
    'campaign',
    'background',
    'featCategory',
    'exclusiveFeatCategory',
  ]) {
    if (p[k] !== undefined)
      unverified.push(
        stripTags(
          typeof p[k] === 'string' ? p[k] : (p.otherSummary?.entry ?? JSON.stringify(p[k])),
        ),
      );
  }
  return {
    ability,
    race: (p.race ?? []).map((r: Json) => ({ name: r.name, subrace: r.subrace ?? null })),
    level: typeof p.level === 'number' ? p.level : (p.level?.level ?? 0),
    proficiency: prof,
    spellcasting: Boolean(p.spellcasting || p.spellcastingFeature || p.spellcasting2020),
    feat: (p.feat ?? []).map((f: string) => stripTags(f.split('|')[0] ?? f)),
    unverified,
  };
}
function buildFeats(raw: Json) {
  return resolveCopies(raw.feat)
    .filter((f) => allowed(f.source))
    .map((f) => ({
      id: `${slug(f.name)}--${f.source.toLowerCase()}`,
      name: f.name,
      source: f.source,
      prerequisites: (f.prerequisite ?? []).map(prereqOf),
      abilityOptions: abilityOptions(f.ability),
      text: textOf(f.entries),
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

// ---------- weapons ----------
const DAMAGE_TYPES: Record<string, string> = {
  B: 'bludgeoning',
  P: 'piercing',
  S: 'slashing',
  R: 'radiant',
  N: 'necrotic',
};
/** Weapons from items-base.json. DMG firearms and futuristic weapons (property "AF") are left out. */
function buildWeapons(raw: Json) {
  return (raw.baseitem as Json[])
    .filter(
      (i) =>
        i.weaponCategory &&
        (i.type === 'M' || i.type === 'R') &&
        !(i.property ?? []).some((p: string) => p.startsWith('AF')),
    )
    .map((i) => ({
      id: `${slug(i.name)}--${i.source.toLowerCase()}`,
      name: i.name as string,
      source: i.source as string,
      category: i.weaponCategory as 'simple' | 'martial',
      ranged: i.type === 'R',
      finesse: (i.property ?? []).includes('F'),
      damage: i.dmg1 ? `${i.dmg1} ${DAMAGE_TYPES[i.dmgType] ?? ''}`.trim() : '',
      range: (i.range as string | undefined) ?? '',
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

async function main() {
  const dir = process.argv[2];
  fs.mkdirSync(OUT, { recursive: true });
  const write = (name: string, data: unknown) => {
    fs.writeFileSync(path.join(OUT, `${name}.json`), JSON.stringify(data));
    console.log(`${name}.json: ${(data as unknown[]).length} entries`);
  };
  write('weapons', buildWeapons(await load('items-base', dir)));
  if (process.env.ONLY_WEAPONS) return;
  const [races, backgrounds, feats] = await Promise.all(
    ['races', 'backgrounds', 'feats'].map((n) => load(n, dir)),
  );
  write('races', buildRaces(races));
  write('backgrounds', buildBackgrounds(backgrounds));
  write('feats', buildFeats(feats));
}
await main();
