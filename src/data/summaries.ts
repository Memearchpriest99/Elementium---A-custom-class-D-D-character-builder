/** The committed summaries (src/data/summaries.json), validated, and the one lookup the screens use. */
import { loadGameData } from './index';
import {
  enumerateRulesText,
  isLongRulesText,
  lookupSummary,
  type RulesTextEntry,
} from './rulesText';
import { SummariesSchema, type SummaryRecord } from './schemas';
import summariesJson from './summaries.json';

export const SUMMARIES: readonly SummaryRecord[] = SummariesSchema.parse(summariesJson);

/** Every rules text entry by id, as the committed data enumerates them. */
export const ENTRIES_BY_ID: ReadonlyMap<string, RulesTextEntry> = new Map(
  enumerateRulesText(loadGameData()).map((e) => [e.id, e] as const),
);

const TRAIT_ID_BY_TEXT: ReadonlyMap<string, string> = new Map(
  [...ENTRIES_BY_ID.values()].filter((e) => e.source === 'trait').map((e) => [e.text, e.id] as const),
);

/** The id of a racial trait's rules text, by its text (one entry per distinct text); null when the text is no trait's. */
export function traitRuleId(text: string): string | null {
  return TRAIT_ID_BY_TEXT.get(text) ?? null;
}

/**
 * The one-line summary the screen shows for rules-text entry `id`. Undefined when there is no id (a composed or clipped
 * text the screen shows without an entry), when the entry is 60 characters or fewer, or when no summary was written for
 * the entry's current text (out of date: the full text shows instead).
 */
export function summaryFor(
  id: string | null,
  records: readonly SummaryRecord[] = SUMMARIES,
  entries: ReadonlyMap<string, RulesTextEntry> = ENTRIES_BY_ID,
): string | undefined {
  if (id === null) return undefined;
  const entry = entries.get(id);
  if (!entry || !isLongRulesText(entry.text)) return undefined;
  return lookupSummary(records, id, entry.text);
}
