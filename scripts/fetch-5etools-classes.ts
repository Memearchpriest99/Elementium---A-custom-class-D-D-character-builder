/**
 * Builds the class / subclass / spell snapshot for the balance sim: src/data/5e/classes.json and spells.json.
 *
 *   node scripts/fetch-5etools-classes.ts            # download from the 2014.5e.tools source repository
 *   node scripts/fetch-5etools-classes.ts <dir>      # use already-downloaded files (class-*.json, spells-*.json,
 *                                                    #   class-index.json, spells-index.json, gendata-spell-source-lookup.json,
 *                                                    #   optionalfeatures.json)
 *
 * Run manually; the app never touches the network and never imports these two files (sim and scripts only).
 * Output is flattened and tag-stripped (dice and numbers are kept) and validated by src/data/schemas.ts.
 * 5e.tools content is third-party material: keep the snapshot for personal use only.
 */
import fs from 'node:fs';
import path from 'node:path';

// Source repository of https://2014.5e.tools (2014 rules only); the site itself blocks scripted access.
const BASE = 'https://raw.githubusercontent.com/5etools-mirror-3/5etools-2014-src/main/data';
const OUT = path.resolve(import.meta.dirname, '../src/data/5e');
/** Drops Unearthed Arcana (UA*, AU) and the Plane Shift PDFs (PS*); every official published source is kept. */
const excluded = (src: string) => src === 'AU' || src.startsWith('UA') || src.startsWith('PS');

type Json = any; // eslint-disable-line @typescript-eslint/no-explicit-any

async function load(remote: string, local: string, dir?: string): Promise<Json> {
  if (dir) return JSON.parse(fs.readFileSync(path.join(dir, local), 'utf8'));
  const res = await fetch(`${BASE}/${remote}`);
  if (!res.ok) throw new Error(`${remote}: HTTP ${res.status}`);
  return res.json();
}

// ---------- text helpers ----------
const DISPLAY_THIRD = new Set([
  'spell', 'item', 'condition', 'creature', 'class', 'race', 'background', 'feat', 'sense', 'skill', 'action', 'status',
  'disease', 'hazard', 'object', 'vehicle', 'trap', 'deity', 'language', 'table', 'variantrule', 'optfeature',
]); // prettier-ignore

/** Tag stripper for rules text: keeps dice, numbers and display names. */
export function stripTags(s: string): string {
  let prev: string;
  do {
    prev = s;
    s = s.replace(
      /\{@([a-zA-Z0-9]+)(?: ([^{}]*))?\}/g,
      (_m, tag: string, body: string | undefined) => {
        const p = (body ?? '').split('|');
        switch (tag) {
          case 'h':
            return 'Hit: ';
          case 'scaledamage':
          case 'scaledice':
            return p[2] ?? p[0] ?? '';
          case 'book':
          case 'adventure':
            return p[3] || p[0] || '';
          case 'dc':
            return `DC ${p[0]}`;
          case 'hit':
            return /^[+-]/.test(p[0] ?? '') ? (p[0] ?? '') : `+${p[0]}`;
          case 'atk':
            return (p[0] ?? '')
              .split(',')
              .map(
                (a) =>
                  ({
                    mw: 'Melee Weapon Attack:',
                    rw: 'Ranged Weapon Attack:',
                    ms: 'Melee Spell Attack:',
                    rs: 'Ranged Spell Attack:',
                  })[a.trim()] ?? a,
              )
              .join(' or ');
          case 'recharge':
            return `(Recharge ${p[0] || 6}${(p[0] || '6') === '6' ? '' : '-6'})`;
          case 'chance':
            return `${p[0]} percent`;
          default:
            return DISPLAY_THIRD.has(tag) ? ((p[2] || p[0]) ?? '') : (p[0] ?? '');
        }
      },
    );
  } while (s !== prev);
  return s.replace(/\s+/g, ' ').trim();
}

const unresolved: string[] = [];
type Resolver = (kind: 'classFeature' | 'subclassFeature', ref: string) => Json | undefined;

function cellText(c: Json): string {
  if (c == null) return '';
  if (typeof c === 'string') return stripTags(c);
  if (typeof c === 'number') return String(c);
  if (c.type === 'cell' && c.roll) {
    const r = c.roll;
    return r.exact !== undefined ? String(r.exact) : `${r.min}-${r.max}`;
  }
  if (c.type === 'bonus') return `+${c.value}`;
  if (c.type === 'bonusSpeed') return `+${c.value} ft.`;
  if (c.type === 'dice')
    return (c.toRoll ?? []).map((d: Json) => `${d.number}d${d.faces}`).join(' + ');
  return stripTags(JSON.stringify(c));
}

function textOf(e: Json, resolve: Resolver): string {
  if (e == null) return '';
  if (typeof e === 'string') return stripTags(e);
  if (Array.isArray(e))
    return e
      .map((x) => textOf(x, resolve))
      .filter(Boolean)
      .join('\n');
  const named = (body: string) => (e.name ? `${stripTags(e.name)}. ${body}` : body);
  switch (e.type) {
    case 'list':
      return (e.items ?? [])
        .map((i: Json) =>
          typeof i === 'string'
            ? `• ${stripTags(i)}`
            : i.name
              ? `• ${stripTags(i.name)} ${textOf(i.entry ?? i.entries, resolve)}`
              : `• ${textOf(i, resolve)}`,
        )
        .join('\n');
    case 'table': {
      const lines: string[] = [];
      if (e.caption) lines.push(stripTags(e.caption));
      if (e.colLabels) lines.push((e.colLabels as string[]).map(stripTags).join(' | '));
      for (const r of e.rows ?? []) {
        const cells: Json[] = Array.isArray(r) ? r : (r.row ?? []);
        lines.push(cells.map(cellText).join(' | '));
      }
      return lines.join('\n');
    }
    case 'item':
      return `${stripTags(e.name ?? '')} ${textOf(e.entry ?? e.entries, resolve)}`.trim();
    case 'abilityDc':
      return `${stripTags(e.name ?? 'Spell')} save DC = 8 + your proficiency bonus + your ${(e.attributes ?? []).join('/')} modifier`;
    case 'abilityAttackMod':
      return `${stripTags(e.name ?? 'Spell')} attack modifier = your proficiency bonus + your ${(e.attributes ?? []).join('/')} modifier`;
    case 'refClassFeature':
    case 'refSubclassFeature': {
      const kind = e.type === 'refClassFeature' ? 'classFeature' : 'subclassFeature';
      const ref: string = e[kind];
      const f = resolve(kind, ref);
      if (!f) {
        unresolved.push(`${kind}: ${ref}`);
        return '';
      }
      return `${stripTags(f.name)}. ${textOf(f.entries, resolve)}`;
    }
    case 'refOptionalfeature':
      return stripTags(String(e.optionalfeature ?? '').split('|')[0] ?? '');
    case 'options':
      return textOf(e.entries, resolve);
    case 'quote':
      return textOf(e.entries, resolve);
    default:
      return named(textOf(e.entries ?? e.entry ?? '', resolve));
  }
}

// ---------- optional features (invocations, maneuvers, metamagic, ...) ----------
/** Prerequisites of an optional feature as plain text ("Level 5; Pact of the Blade"). */
function prerequisiteText(pre: Json[] | undefined): string {
  const out: string[] = [];
  for (const p of pre ?? []) {
    for (const [k, v] of Object.entries(p as Record<string, Json>)) {
      if (k === 'level')
        out.push(
          `${v.class ? `${v.class.name} ` : ''}level ${v.level}`.replace(/^./, (c) =>
            c.toUpperCase(),
          ),
        );
      else if (k === 'spell')
        out.push(`Spell: ${(v as string[]).map((x) => x.split('#')[0]).join(' or ')}`);
      else if (k === 'pact') out.push(`Pact of the ${v}`);
      else if (k === 'patron') out.push(`Patron: ${v}`);
      else if (k === 'item') out.push(`Item: ${(v as string[]).join(' or ')}`);
      else if (k === 'feature') out.push(`Feature: ${(v as string[]).map(stripTags).join(' or ')}`);
      else if (k === 'other') out.push(stripTags(String(v)));
      else out.push(`${k}: ${stripTags(JSON.stringify(v))}`);
    }
  }
  return out.join('; ');
}

function buildOptions(raw: Json) {
  const noResolve: Resolver = () => undefined;
  return (raw.optionalfeature as Json[])
    .filter((o) => !excluded(o.source))
    .map((o) => ({
      name: stripTags(o.name),
      source: o.source as string,
      featureType: (o.featureType ?? []) as string[],
      text: textOf(o.entries, noResolve),
      ...(o.prerequisite ? { prerequisite: prerequisiteText(o.prerequisite) } : {}),
      ...(o.consumes?.name ? { consumes: String(o.consumes.name) } : {}),
    }))
    .sort(
      (a, b) =>
        a.featureType.join('+').localeCompare(b.featureType.join('+')) ||
        a.name.localeCompare(b.name),
    );
}

// ---------- class helpers ----------
const profBonus = (level: number) => 2 + Math.floor((level - 1) / 4);

function flattenTable(groups: Json[] | undefined) {
  const table = Array.from({ length: 20 }, (_, i) => ({
    level: i + 1,
    profBonus: profBonus(i + 1),
    columns: {} as Record<string, string>,
    slots: null as number[] | null,
  }));
  for (const g of groups ?? []) {
    if (g.rowsSpellProgression) {
      g.rowsSpellProgression.forEach((r: number[], i: number) => {
        if (table[i]) table[i].slots = r;
      });
      continue;
    }
    const labels: string[] = (g.colLabels ?? []).map(stripTags);
    (g.rows ?? []).forEach((r: Json[], i: number) => {
      const row = table[i];
      if (!row) return;
      r.forEach((c, j) => {
        let label = labels[j] ?? `col${j}`;
        while (label in row.columns) label += '*';
        row.columns[label] = cellText(c);
      });
    });
  }
  return table;
}

const CASTER: Record<string, 'full' | 'half' | 'third' | 'pact' | 'artificer'> = {
  full: 'full',
  '1/2': 'half',
  '1/3': 'third',
  pact: 'pact',
  artificer: 'artificer',
};
const casterOf = (x: string | undefined) => (x ? (CASTER[x] ?? null) : null);

function startingProfs(sp: Json) {
  const skill = (sp?.skills ?? [])[0];
  let skills: { count: number; from: string[] } | null = null;
  if (skill?.choose) skills = { count: skill.choose.count ?? 1, from: skill.choose.from ?? [] };
  else if (skill?.any) skills = { count: skill.any, from: [] };
  const list = (a: Json[] | undefined) =>
    (a ?? []).map((x) => stripTags(typeof x === 'string' ? x : JSON.stringify(x)));
  return {
    armor: list(sp?.armor),
    weapons: list(sp?.weapons),
    tools: list(sp?.tools),
    skills,
  };
}

/** progression is an array indexed by level-1 or an object {level: count}; returned as cumulative per-level counts. */
function optionalFeatures(raw: Json[] | undefined) {
  return (raw ?? [])
    .filter((o) => o.name && o.progression)
    .map((o) => {
      let counts: number[];
      if (Array.isArray(o.progression)) counts = o.progression;
      else {
        counts = [];
        let cur = 0;
        for (let l = 1; l <= 20; l++) {
          cur = o.progression[String(l)] ?? cur;
          counts.push(cur);
        }
      }
      return { name: stripTags(o.name), featureType: o.featureType ?? [], progression: counts };
    });
}

const lc = (s: string) => s.toLowerCase();

// ---------- spells ----------
const SCHOOLS: Record<string, string> = {
  A: 'Abjuration', C: 'Conjuration', D: 'Divination', E: 'Enchantment',
  V: 'Evocation', I: 'Illusion', N: 'Necromancy', T: 'Transmutation',
}; // prettier-ignore

function rangeText(r: Json): string {
  if (!r) return '';
  const d = r.distance;
  const dist = d
    ? d.amount
      ? `${d.amount} ${d.amount === 1 ? d.type.replace(/s$/, '') : d.type}`
      : cap(d.type)
    : '';
  if (r.type === 'point') return dist;
  if (r.type === 'special') return 'Special';
  const shape =
    d?.type === 'feet' && d.amount
      ? `${d.amount}-foot ${r.type}`
      : `${dist ? `${dist} ` : ''}${r.type}`;
  return `Self (${shape})`;
}
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

function durationText(ds: Json[] | undefined): { text: string; concentration: boolean } {
  const d = ds?.[0];
  if (!d) return { text: '', concentration: false };
  const conc = Boolean(d.concentration);
  let t: string;
  switch (d.type) {
    case 'instant':
      t = 'Instantaneous';
      break;
    case 'permanent':
      t = `Until dispelled${d.ends?.includes('trigger') ? ' or triggered' : ''}`;
      break;
    case 'special':
      t = 'Special';
      break;
    default: {
      const x = d.duration;
      const len = x ? `${x.amount} ${x.type}${x.amount === 1 ? '' : 's'}` : '';
      t = d.type === 'timed' ? `${d.concentration ? 'up to ' : ''}${len}` : len;
    }
  }
  return { text: conc ? `Concentration, ${t}` : t, concentration: conc };
}

function componentsText(c: Json): string {
  if (!c) return '';
  const out: string[] = [];
  if (c.v) out.push('V');
  if (c.s) out.push('S');
  if (c.m) {
    const m = typeof c.m === 'string' ? c.m : (c.m.text ?? '');
    out.push(`M (${stripTags(m)})`);
  }
  if (c.r) out.push('R');
  return out.join(', ');
}

const diceAvg = (expr: string): number => {
  let total = 0;
  for (const m of expr.matchAll(/(\d+)d(\d+)/g)) total += (Number(m[1]) * (Number(m[2]) + 1)) / 2;
  const rest = expr.replace(/\d+d\d+/g, '');
  for (const m of rest.matchAll(/([+-])\s*(\d+)(?!\s*[×x*])/g))
    total += (m[1] === '-' ? -1 : 1) * Number(m[2]);
  return total;
};
const round2 = (n: number) => Math.round(n * 100) / 100;

/** Damage dice come from the {@damage} tags of the raw text; `average` sums them all (several damage types add up). */
function damageDice(spell: Json) {
  const raw = JSON.stringify(spell.entries ?? []);
  // Cantrip text repeats every tier's dice in {@damage} tags, so those use the scaling table's first tier instead
  const scalings = [spell.scalingLevelDice].flat().filter((x) => x?.scaling);
  const base = scalings.length
    ? scalings.filter((x) => x.scaling['1'] !== undefined).map((x) => String(x.scaling['1']))
    : [...raw.matchAll(/\{@damage ([^}|]+)[^}]*\}/g)].map((m) => m[1]!.trim());
  const hi = JSON.stringify(spell.entriesHigherLevel ?? []);
  let perSlot = [...hi.matchAll(/\{@scaledamage [^|}]*\|[^|}]*\|([^}|]+)[^}]*\}/g)].map((m) =>
    m[1]!.trim(),
  );
  // Frost Fingers writes its per-slot dice as a plain {@damage} tag after "increases by"
  if (!perSlot.length)
    perSlot = [...hi.matchAll(/increases by \{@damage ([^}|]+)[^}]*\}/g)].map((m) => m[1]!.trim());
  let cantrip: Record<string, string> | undefined;
  if (scalings[0]) cantrip = scalings[0].scaling;
  if (!base.length && !cantrip) return null;
  const average = base.reduce((a, d) => a + diceAvg(d), 0);
  return {
    dice: base,
    average: round2(average),
    perSlotLevelDice: perSlot,
    perSlotLevelAverage: round2(perSlot.reduce((a, d) => a + diceAvg(d), 0)),
    ...(cantrip
      ? {
          cantripDice: cantrip,
          cantripAverage: Object.fromEntries(
            Object.entries(cantrip).map(([k, v]) => [k, round2(diceAvg(v))]),
          ),
        }
      : {}),
  };
}

function buildSpells(raws: Json[], lookup: Json, classNames: Set<string>) {
  const noResolve: Resolver = () => undefined;
  const out = raws
    .flatMap((r) => r.spell as Json[])
    .filter((s) => !excluded(s.source))
    .map((s) => {
      const lk = lookup[lc(s.source)]?.[lc(s.name)] ?? {};
      const classes = new Set<string>();
      for (const group of [lk.class, lk.classVariant])
        for (const byClass of Object.values<Json>(group ?? {}))
          for (const c of Object.keys(byClass)) if (classNames.has(c)) classes.add(c);
      const subclassLists = new Set<string>();
      for (const [classSrc, byClass] of Object.entries<Json>(lk.subclass ?? {}))
        for (const [cls, bySubSrc] of Object.entries<Json>(byClass))
          for (const [subSrc, bySub] of Object.entries<Json>(bySubSrc))
            if (!excluded(subSrc) && !excluded(classSrc))
              for (const sub of Object.values<Json>(bySub))
                subclassLists.add(`${cls}: ${sub.name}`);
      const time = s.time?.[0];
      const dur = durationText(s.duration);
      return {
        name: s.name as string,
        source: s.source as string,
        level: s.level as number,
        school: SCHOOLS[s.school] ?? s.school,
        castTime: time
          ? `${time.number} ${time.unit}${time.condition ? `, ${stripTags(time.condition)}` : ''}`
          : '',
        range: rangeText(s.range),
        components: componentsText(s.components),
        concentration: dur.concentration,
        ritual: Boolean(s.meta?.ritual),
        durationText: dur.text,
        text: textOf(s.entries, noResolve),
        atHigherLevels: textOf(s.entriesHigherLevel, noResolve),
        damageInflict: s.damageInflict ?? [],
        conditionInflict: s.conditionInflict ?? [],
        savingThrow: s.savingThrow ?? [],
        spellAttack: s.spellAttack ?? [],
        areaTags: s.areaTags ?? [],
        miscTags: s.miscTags ?? [],
        abilityCheck: s.abilityCheck ?? [],
        classes: [...classes].sort(),
        subclassLists: [...subclassLists].sort(),
        damageDice: damageDice(s),
      };
    });
  return out.sort(
    (a, b) => a.level - b.level || a.name.localeCompare(b.name) || a.source.localeCompare(b.source),
  );
}

// ---------- classes ----------
function buildClasses(files: Json[]) {
  const classFeatures = new Map<string, Json>();
  const subFeatures = new Map<string, Json>();
  for (const f of files) {
    for (const x of f.classFeature ?? [])
      classFeatures.set(lc(`${x.name}|${x.className}|${x.classSource}|${x.level}|${x.source}`), x);
    for (const x of f.subclassFeature ?? [])
      subFeatures.set(
        lc(
          `${x.name}|${x.className}|${x.classSource}|${x.subclassShortName}|${x.subclassSource}|${x.level}|${x.source}`,
        ),
        x,
      );
  }
  const resolve: Resolver = (kind, ref) => {
    const p = ref.split('|');
    if (kind === 'classFeature') {
      const [name, cls, cSrc, level, src] = p;
      const classSource = cSrc || 'PHB';
      return classFeatures.get(lc(`${name}|${cls}|${classSource}|${level}|${src || classSource}`));
    }
    const [name, cls, cSrc, sub, sSrc, level, src] = p;
    const classSource = cSrc || 'PHB';
    const subSource = sSrc || classSource;
    return subFeatures.get(
      lc(`${name}|${cls}|${classSource}|${sub}|${subSource}|${level}|${src || subSource}`),
    );
  };
  const feature = (kind: 'classFeature' | 'subclassFeature', ref: string) => {
    const f = resolve(kind, ref);
    if (!f) {
      unresolved.push(`${kind}: ${ref}`);
      return null;
    }
    return { name: stripTags(f.name), level: f.level as number, text: textOf(f.entries, resolve) };
  };

  const classes: Json[] = [];
  const subclasses: Json[] = [];
  for (const f of files) {
    for (const c of f.class ?? []) {
      if (excluded(c.source) || c.isSidekick) continue;
      const features = (c.classFeatures ?? [])
        .filter(
          (r: Json) =>
            !(typeof r === 'object' && r.gainSubclassFeature && / feature\|/.test(r.classFeature)),
        )
        .map((r: Json) => feature('classFeature', typeof r === 'string' ? r : r.classFeature))
        .filter(Boolean);
      const req = c.multiclassing?.requirements ?? {};
      const abilities = new Set<string>([
        ...Object.keys(req).filter((k) => k !== 'or'),
        ...(req.or ?? []).flatMap(Object.keys),
      ]);
      classes.push({
        name: c.name,
        source: c.source,
        hitDie: c.hd.faces,
        primaryAbility: [...abilities],
        spellcastingAbility: c.spellcastingAbility ?? null,
        savingThrows: c.proficiency ?? [],
        startingProficiencies: startingProfs(c.startingProficiencies),
        casterProgression: casterOf(c.casterProgression),
        preparedSpells: c.preparedSpells ? String(c.preparedSpells).replace(/<\$|\$>/g, '') : null,
        cantripProgression: c.cantripProgression ?? null,
        spellsKnownProgression: c.spellsKnownProgression ?? null,
        optionalFeatures: optionalFeatures(c.optionalfeatureProgression),
        table: flattenTable(c.classTableGroups),
        features,
        subclassTitle: c.subclassTitle ?? null,
      });
    }
  }
  const classKey = (n: string, s: string) => `${n}|${s}`;
  for (const f of files) {
    for (const s of f.subclass ?? []) {
      if (excluded(s.source) || excluded(s.classSource)) continue;
      const additional = s.additionalSpells ?? null;
      const m = /class=(\w+)/.exec(
        JSON.stringify(additional?.flatMap((a: Json) => Object.values(a.expanded ?? {})) ?? ''),
      );
      subclasses.push({
        className: s.className,
        classSource: s.classSource,
        name: stripTags(s.name),
        shortName: s.shortName ?? s.name,
        source: s.source,
        features: (s.subclassFeatures ?? [])
          .map((r: string) => feature('subclassFeature', r))
          .filter(Boolean),
        ...(additional ? { additionalSpells: additional } : {}),
        ...(s.spellcastingAbility ? { spellcastingAbility: s.spellcastingAbility } : {}),
        ...(casterOf(s.casterProgression)
          ? { casterProgression: casterOf(s.casterProgression) }
          : {}),
        ...(s.cantripProgression ? { cantripProgression: s.cantripProgression } : {}),
        ...(s.spellsKnownProgression ? { spellsKnownProgression: s.spellsKnownProgression } : {}),
        ...(m ? { spellList: m[1] } : {}),
        ...(s.subclassTableGroups ? { table: flattenTable(s.subclassTableGroups) } : {}),
        optionalFeatures: optionalFeatures(s.optionalfeatureProgression),
      });
    }
  }
  const byClass = new Map(classes.map((c) => [classKey(c.name, c.source), c]));
  const orphans: string[] = [];
  for (const s of subclasses) {
    const c = byClass.get(classKey(s.className, s.classSource));
    if (!c) {
      orphans.push(`${s.name} (${s.className}|${s.classSource})`);
      continue;
    }
    const { className, classSource, ...rest } = s;
    void className;
    void classSource;
    (c.subclasses ??= []).push(rest);
  }
  for (const c of classes) c.subclasses ??= [];
  classes.sort((a, b) => a.name.localeCompare(b.name));
  return { classes, orphans };
}

async function main() {
  const dir = process.argv[2];
  const classIndex = (await load('class/index.json', 'class-index.json', dir)) as Record<
    string,
    string
  >;
  const classFiles: Json[] = [];
  for (const [name, file] of Object.entries(classIndex)) {
    if (name === 'sidekick' || name === 'mystic') continue; // sidekicks are NPC stat blocks; the Mystic is Unearthed Arcana
    classFiles.push(await load(`class/${file}`, file, dir));
  }
  const { classes, orphans } = buildClasses(classFiles);

  const spellIndex = (await load('spells/index.json', 'spells-index.json', dir)) as Record<
    string,
    string
  >;
  const spellFiles: Json[] = [];
  for (const [src, file] of Object.entries(spellIndex))
    if (!excluded(src)) spellFiles.push(await load(`spells/${file}`, file, dir));
  const lookup = await load(
    'generated/gendata-spell-source-lookup.json',
    'gendata-spell-source-lookup.json',
    dir,
  );
  const spells = buildSpells(spellFiles, lookup, new Set(classes.map((c) => c.name)));

  const options = buildOptions(await load('optionalfeatures.json', 'optionalfeatures.json', dir));

  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(path.join(OUT, 'options.json'), JSON.stringify(options));
  fs.writeFileSync(path.join(OUT, 'classes.json'), JSON.stringify(classes));
  fs.writeFileSync(path.join(OUT, 'spells.json'), JSON.stringify(spells));

  let subTotal = 0;
  for (const c of classes) {
    const n = spells.filter((s) => s.classes.includes(c.name)).length;
    subTotal += c.subclasses.length;
    console.log(
      `${c.name} (${c.source}): ${c.features.length} features, ${c.subclasses.length} subclasses, ${n} spells on list`,
    );
  }
  console.log(`classes.json: ${classes.length} classes, ${subTotal} subclasses`);
  console.log(`spells.json: ${spells.length} spells`);
  console.log(`options.json: ${options.length} optional features`);
  const empty = classes.flatMap((c) =>
    c.subclasses.filter((s: Json) => !s.features.length).map((s: Json) => `${c.name}: ${s.name}`),
  );
  if (empty.length) console.log(`subclasses without features: ${empty.join('; ')}`);
  if (orphans.length) console.log(`subclasses without a class: ${orphans.join('; ')}`);
  const un = [...new Set(unresolved)];
  console.log(
    `unresolved feature references: ${un.length}${un.length ? `\n  ${un.join('\n  ')}` : ''}`,
  );
}
await main();
