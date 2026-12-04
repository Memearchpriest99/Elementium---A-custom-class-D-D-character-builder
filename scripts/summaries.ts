/**
 * Summaries tooling for src/data/summaries.json. Drafting and judging are agent work outside this script; it only
 * builds the worklist and merges a drafted batch.
 *
 *   node scripts/summaries.ts todo <out.json> [--source own|feats-backgrounds|traits]
 *       writes [{id, text}] for long rules text (over 60 characters) that has no summary or an out-of-date one
 *   node scripts/summaries.ts apply <file.json>
 *       merges [{id, summary}] into the summaries file, stamping each entry's current text; rejects the whole batch
 *       on an unknown id, a duplicate, a summary over 80 characters or an entry of 60 characters or fewer
 *
 * pnpm aliases: `pnpm summaries todo ...`, `pnpm summaries apply ...`.
 */
import fs from 'node:fs';
import path from 'node:path';
import { z } from 'zod';
import {
  enumerateRulesText,
  mergeSummaries,
  worklist,
  type RulesTextSources,
  type SummarySourceGroup,
} from '../src/data/rulesText.ts';
import {
  AbilitiesSchema,
  BackgroundSchema,
  ClassDataSchema,
  FeatSchema,
  MasterCallingSchema,
  RaceSchema,
  SpiritCallingSchema,
  SummariesSchema,
  WeaverCallingSchema,
} from '../src/data/schemas.ts';

const root = path.resolve(import.meta.dirname, '..');
const dataDir = path.join(root, 'src/data');
const SUMMARIES_PATH = path.join(dataDir, 'summaries.json');
const GROUPS: SummarySourceGroup[] = ['own', 'feats-backgrounds', 'traits'];

const readJson = (rel: string): unknown =>
  JSON.parse(fs.readFileSync(path.join(dataDir, rel), 'utf8'));

/** The same parsed sources `loadGameData()` reads, read from disk (this script cannot import the JSON modules). */
function loadSources(): RulesTextSources {
  return {
    abilities: AbilitiesSchema.parse(readJson('abilities.json')),
    cls: ClassDataSchema.parse(readJson('class/elementium.json')),
    calling: MasterCallingSchema.parse(readJson('class/masterCalling.json')),
    spirit: SpiritCallingSchema.parse(readJson('class/spiritCalling.json')),
    weaver: WeaverCallingSchema.parse(readJson('class/weaverCalling.json')),
    feats: z.array(FeatSchema).parse(readJson('5e/feats.json')),
    backgrounds: z.array(BackgroundSchema).parse(readJson('5e/backgrounds.json')),
    races: z.array(RaceSchema).parse(readJson('5e/races.json')),
  };
}

const readSummaries = () => SummariesSchema.parse(readJson('summaries.json'));

function todo(out: string, args: string[]) {
  const i = args.indexOf('--source');
  const group = i === -1 ? undefined : args[i + 1];
  if (group !== undefined && !GROUPS.includes(group as SummarySourceGroup)) {
    fail(`--source must be one of ${GROUPS.join(', ')}`);
  }
  const entries = enumerateRulesText(loadSources());
  const list = worklist(entries, readSummaries(), group as SummarySourceGroup | undefined);
  fs.writeFileSync(out, JSON.stringify(list, null, 2) + '\n');
  const total = entries.filter((e) => e.long).length;
  console.log(
    `${list.length} of ${total} long rules text entries need a summary${group ? ` (${group})` : ''}: ${out}`,
  );
}

function apply(file: string) {
  const entries = enumerateRulesText(loadSources());
  const inputs: unknown = JSON.parse(fs.readFileSync(file, 'utf8'));
  const result = mergeSummaries(readSummaries(), inputs, entries);
  if (!result.ok) {
    for (const e of result.errors) console.error(e);
    fail(`nothing written: ${result.errors.length} problem(s)`);
  }
  fs.writeFileSync(SUMMARIES_PATH, JSON.stringify(result.records, null, 2) + '\n');
  console.log(`summaries.json now holds ${result.records.length} summaries`);
}

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}

const [command, arg, ...rest] = process.argv.slice(2);
if (command === 'todo' && arg) todo(arg, rest);
else if (command === 'apply' && arg) apply(arg);
else
  fail(
    'usage: summaries.ts todo <out.json> [--source own|feats-backgrounds|traits] | apply <file.json>',
  );
