/**
 * Every rules text entry that a summary can belong to, with its stable id, plus the pure checks and merges the summaries
 * tooling (`scripts/summaries.ts`) and the summaries tests share. Browser-safe: no Node imports, JSON comes in as data.
 * See docs/tree-content.md "Summaries" and docs/adr/0001-summaries-in-one-file.md.
 */
import {
  LONG_RULES_TEXT_LENGTH,
  SUMMARY_MAX_LENGTH,
  SummaryInputSchema,
  type Abilities,
  type Background,
  type ClassData,
  type Feat,
  type MasterCalling,
  type Race,
  type SpiritCalling,
  type SummaryRecord,
  type WeaverCalling,
} from './schemas.ts';

export const MAX_SUMMARY_LENGTH = SUMMARY_MAX_LENGTH;

export type RulesTextSource = 'node' | 'variant' | 'class' | 'calling' | 'feat' | 'background' | 'trait';
/** The `todo --source` groups: `own` is our own content, `feats-backgrounds` and `traits` the 5e snapshot. */
export type SummarySourceGroup = 'own' | 'feats-backgrounds' | 'traits';

export interface RulesTextEntry {
  id: string;
  source: RulesTextSource;
  text: string;
  /** longer than 60 characters: only these get a summary */
  long: boolean;
}

/** The parsed game data the enumeration reads (what `loadGameData()` returns, and what the script parses from JSON). */
export interface RulesTextSources {
  abilities: Abilities;
  cls: ClassData;
  calling: MasterCalling;
  spirit: SpiritCalling;
  weaver: WeaverCalling;
  feats: Feat[];
  backgrounds: Background[];
  races: Race[];
}

/** The one 60-character rule: rules text longer than this gets a summary and a disclosure (docs/visual-theme.md). */
export function isLongRulesText(text: string): boolean {
  return text.length > LONG_RULES_TEXT_LENGTH;
}

export function sourceGroupOf(source: RulesTextSource): SummarySourceGroup {
  if (source === 'feat' || source === 'background') return 'feats-backgrounds';
  if (source === 'trait') return 'traits';
  return 'own';
}

const slug = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

/** The id of a class feature's rules text, by its name (`class:chi`). */
export const classRuleId = (featureName: string): string => `class:${slug(featureName)}`;

/**
 * Enumerates every rules text entry, in a fixed order. Ids:
 * - `node:<key>` (Chakra node text), `node:<key>:<element>` (an element variant of that node)
 * - `class:<slug of feature name>`
 * - `calling:master:<element>:<sub-element>:<field>`, `calling:weaver:...`, `calling:spirit:...` (Calling features)
 * - `feat:<feat id>`, `background:<background id>` (background feature)
 * - `trait:<slug of trait name>`: one entry per distinct trait text, shared by every race that has it. A name used by
 *   two different texts gets the race id appended, then a counter.
 */
export function enumerateRulesText(src: RulesTextSources): RulesTextEntry[] {
  const out: RulesTextEntry[] = [];
  const add = (id: string, source: RulesTextSource, text: string) => {
    out.push({ id, source, text, long: isLongRulesText(text) });
  };

  for (const [key, node] of Object.entries(src.abilities)) {
    add(`node:${key}`, 'node', node.text);
    for (const [element, text] of Object.entries(node.elementModifiers ?? {})) {
      add(`node:${key}:${element}`, 'variant', text);
    }
  }

  for (const f of src.cls.features) add(classRuleId(f.name), 'class', f.text);

  for (const [element, { subElements }] of Object.entries(src.calling.elements)) {
    for (const sub of subElements) {
      const base = `calling:master:${element}:${sub.id}`;
      add(`${base}:signature`, 'calling', sub.signature.text);
      add(`${base}:twist`, 'calling', sub.twist.text);
      add(`${base}:deepening`, 'calling', sub.deepening.text);
      add(`${base}:rite`, 'calling', sub.riteText);
      add(`${base}:body`, 'calling', sub.body.text);
      add(`${base}:apex`, 'calling', sub.apex.text);
      for (const imp of sub.imprints) {
        add(`${base}:imprint:${imp.id}:trait`, 'calling', imp.trait);
        add(`${base}:imprint:${imp.id}:body`, 'calling', imp.body);
        add(`${base}:imprint:${imp.id}:apex`, 'calling', imp.apex);
      }
    }
  }

  const w = src.weaver;
  for (const m of w.mixes) {
    const base = `calling:weaver:mix:${m.id}`;
    add(`${base}:role`, 'calling', m.role);
    add(`${base}:verb`, 'calling', m.verb);
    add(`${base}:bolt`, 'calling', m.bolt);
    add(`${base}:twistBolt`, 'calling', m.twistBolt);
    add(`${base}:twistBlast`, 'calling', m.twistBlast);
    add(`${base}:twistWard`, 'calling', m.twistWard);
    add(`${base}:bend`, 'calling', m.bend);
  }
  add('calling:weaver:weave:text', 'calling', w.weave.text);
  add('calling:weaver:weave:combo', 'calling', w.weave.combo.text);
  add('calling:weaver:weave:focus', 'calling', w.weave.focus.text);
  add('calling:weaver:deepening:intro', 'calling', w.deepening.intro);
  for (const f of w.deepening.features) add(`calling:weaver:deepening:${f.id}`, 'calling', f.text);
  add('calling:weaver:deepening:extra', 'calling', w.deepening.extra);
  add('calling:weaver:binding:intro', 'calling', w.bindingIntro);
  for (const b of Object.values(w.bindings)) {
    add(`calling:weaver:binding:${b.id}:feature`, 'calling', b.feature.text);
    add(`calling:weaver:binding:${b.id}:body`, 'calling', b.body.text);
    add(`calling:weaver:binding:${b.id}:apex`, 'calling', b.apex.text);
  }

  const s = src.spirit;
  add('calling:spirit:aspect', 'calling', s.aspect.text);
  for (const p of s.picks) {
    add(`calling:spirit:pick:${p.level}:light`, 'calling', p.light.text);
    if (p.light.twist) add(`calling:spirit:pick:${p.level}:light:twist`, 'calling', p.light.twist.text);
    add(`calling:spirit:pick:${p.level}:dark`, 'calling', p.dark.text);
    if (p.dark.twist) add(`calling:spirit:pick:${p.level}:dark:twist`, 'calling', p.dark.twist.text);
  }
  for (const m of s.dip) add(`calling:spirit:dip:${m.id}`, 'calling', m.text);
  for (const [key, t] of Object.entries(s.turnings)) {
    add(`calling:spirit:turning:${key}:body`, 'calling', t.body);
    add(`calling:spirit:turning:${key}:apex`, 'calling', t.apex.text);
  }
  add('calling:spirit:equilibrium', 'calling', s.equilibrium.text);
  for (const [key, text] of Object.entries(s.tastes)) add(`calling:spirit:taste:${key}`, 'calling', text);

  for (const f of src.feats) add(`feat:${f.id}`, 'feat', f.text);
  for (const b of src.backgrounds) {
    if (b.feature) add(`background:${b.id}`, 'background', b.feature.text);
  }

  const traitIdByText = new Map<string, string>();
  const usedTraitIds = new Set<string>();
  for (const race of src.races) {
    for (const t of race.traits) {
      if (traitIdByText.has(t.text)) continue;
      const base = `trait:${slug(t.name)}`;
      let id = usedTraitIds.has(base) ? `${base}-${slug(race.id)}` : base;
      const stem = id;
      for (let n = 2; usedTraitIds.has(id); n++) id = `${stem}-${n}`;
      usedTraitIds.add(id);
      traitIdByText.set(t.text, id);
      add(id, 'trait', t.text);
    }
  }

  return out;
}

/** The summary stored for `id` when it was written for exactly this `text`; otherwise nothing (show the full text). */
export function lookupSummary(
  records: readonly SummaryRecord[],
  id: string,
  text: string,
): string | undefined {
  const record = records.find((r) => r.id === id);
  return record && record.text === text ? record.summary : undefined;
}

export interface SummaryProblems {
  /** summaries whose id no rules text entry has: a failure */
  unknown: string[];
  /** summaries over the length limit: a failure */
  tooLong: string[];
  /** summaries whose stored text differs from the current text: a warning only */
  stale: string[];
}

export function checkSummaries(records: readonly SummaryRecord[], entries: readonly RulesTextEntry[]): SummaryProblems {
  const byId = new Map(entries.map((e) => [e.id, e]));
  const problems: SummaryProblems = { unknown: [], tooLong: [], stale: [] };
  for (const r of records) {
    const entry = byId.get(r.id);
    if (!entry) {
      problems.unknown.push(r.id);
      continue;
    }
    if (r.summary.length > MAX_SUMMARY_LENGTH) problems.tooLong.push(r.id);
    if (r.text !== entry.text) problems.stale.push(r.id);
  }
  return problems;
}

/** Long entries with no summary, or an out-of-date one: the worklist for a drafting agent. */
export function worklist(
  entries: readonly RulesTextEntry[],
  records: readonly SummaryRecord[],
  group?: SummarySourceGroup,
): { id: string; text: string }[] {
  return entries
    .filter((e) => e.long && (group === undefined || sourceGroupOf(e.source) === group))
    .filter((e) => lookupSummary(records, e.id, e.text) === undefined)
    .map((e) => ({ id: e.id, text: e.text }));
}

export type MergeResult = { ok: true; records: SummaryRecord[] } | { ok: false; errors: string[] };

/**
 * Merges a drafted batch into the stored records. Each summary is stamped with the entry's current text. Unknown ids,
 * duplicate ids, summaries over 80 characters and entries that need no summary (60 characters or fewer) are rejected
 * and nothing is merged.
 */
export function mergeSummaries(
  records: readonly SummaryRecord[],
  inputs: unknown,
  entries: readonly RulesTextEntry[],
): MergeResult {
  const parsed = SummaryInputSchema.array().safeParse(inputs);
  if (!parsed.success) {
    return { ok: false, errors: parsed.error.issues.map((i) => `${String(i.path.join('.')) || 'input'}: ${i.message}`) };
  }
  const byId = new Map(entries.map((e) => [e.id, e]));
  const errors: string[] = [];
  const seen = new Set<string>();
  for (const input of parsed.data) {
    const entry = byId.get(input.id);
    if (seen.has(input.id)) errors.push(`${input.id}: duplicate in this batch`);
    seen.add(input.id);
    if (!entry) errors.push(`${input.id}: unknown id`);
    else if (!entry.long) errors.push(`${input.id}: rules text is 60 characters or fewer, no summary needed`);
  }
  if (errors.length > 0) return { ok: false, errors };

  const merged = new Map(records.map((r) => [r.id, r]));
  for (const input of parsed.data) {
    const entry = byId.get(input.id);
    if (!entry) continue;
    merged.set(input.id, { id: input.id, summary: input.summary, text: entry.text });
  }
  const sorted = [...merged.values()].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  return { ok: true, records: sorted };
}
