import { describe, expect, it } from 'vitest';
import { loadGameData } from './index';
import { SUMMARIES, summaryFor } from './summaries';
import summariesJson from './summaries.json';
import { SummariesSchema, SummaryRecordSchema, type SummaryRecord } from './schemas';
import {
  checkSummaries,
  enumerateRulesText,
  isLongRulesText,
  lookupSummary,
  mergeSummaries,
  sourceGroupOf,
  worklist,
  type RulesTextEntry,
} from './rulesText';

const game = loadGameData();
const entries = enumerateRulesText(game);

const fixture = (id: string, text: string, source: RulesTextEntry['source'] = 'node'): RulesTextEntry => ({
  id,
  source,
  text,
  long: isLongRulesText(text),
});
const LONG = 'x'.repeat(61);
const LONG_B = 'y'.repeat(70);
const SHORT = 'z'.repeat(60);

describe('the 60-character rule', () => {
  it('treats 60 characters as short and 61 as long', () => {
    expect(isLongRulesText(SHORT)).toBe(false);
    expect(isLongRulesText(LONG)).toBe(true);
  });

  it('marks each enumerated entry by the same rule', () => {
    for (const e of entries) expect(e.long).toBe(e.text.length > 60);
  });

  it('finds long entries in our own content', () => {
    expect(entries.filter((e) => e.long).length).toBeGreaterThan(100);
  });
});

describe('enumerateRulesText', () => {
  it('gives every entry a unique id', () => {
    const ids = entries.map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('covers every Chakra node and every element variant', () => {
    const nodes = Object.entries(game.abilities);
    const variants = nodes.flatMap(([k, n]) => Object.keys(n.elementModifiers ?? {}).map((el) => `node:${k}:${el}`));
    const ids = new Set(entries.map((e) => e.id));
    for (const [k] of nodes) expect(ids.has(`node:${k}`)).toBe(true);
    for (const v of variants) expect(ids.has(v)).toBe(true);
    expect(variants.length).toBeGreaterThan(0);
  });

  it('covers class features, Calling features and 5e feats and background features', () => {
    const ids = new Set(entries.map((e) => e.id));
    for (const f of game.cls.features) expect(entries.some((e) => e.source === 'class' && e.text === f.text)).toBe(true);
    for (const feat of game.feats) expect(ids.has(`feat:${feat.id}`)).toBe(true);
    for (const b of game.backgrounds) {
      if (b.feature) expect(ids.has(`background:${b.id}`)).toBe(true);
    }
    expect(entries.some((e) => e.source === 'calling')).toBe(true);
  });

  it('shares one racial trait entry per distinct trait text', () => {
    const distinct = new Set(game.races.flatMap((r) => r.traits.map((t) => t.text)));
    const traitEntries = entries.filter((e) => e.source === 'trait');
    expect(traitEntries.length).toBe(distinct.size);
    expect(new Set(traitEntries.map((e) => e.text)).size).toBe(distinct.size);
  });

  it('maps each entry to its todo source group', () => {
    expect(sourceGroupOf('node')).toBe('own');
    expect(sourceGroupOf('variant')).toBe('own');
    expect(sourceGroupOf('calling')).toBe('own');
    expect(sourceGroupOf('class')).toBe('own');
    expect(sourceGroupOf('feat')).toBe('feats-backgrounds');
    expect(sourceGroupOf('background')).toBe('feats-backgrounds');
    expect(sourceGroupOf('trait')).toBe('traits');
  });
});

describe('summaries schema', () => {
  it('accepts a summary of 80 characters and rejects 81', () => {
    expect(SummaryRecordSchema.safeParse({ id: 'a', summary: 'x'.repeat(80), text: LONG }).success).toBe(true);
    expect(SummaryRecordSchema.safeParse({ id: 'a', summary: 'x'.repeat(81), text: LONG }).success).toBe(false);
  });

  it('rejects an empty summary and duplicate ids', () => {
    expect(SummaryRecordSchema.safeParse({ id: 'a', summary: '', text: LONG }).success).toBe(false);
    const dup: SummaryRecord[] = [
      { id: 'a', summary: 'one', text: LONG },
      { id: 'a', summary: 'two', text: LONG },
    ];
    expect(SummariesSchema.safeParse(dup).success).toBe(false);
  });

  it('parses the committed summaries file', () => {
    expect(SummariesSchema.safeParse(summariesJson).success).toBe(true);
  });
});

describe('unknown ids and over-length summaries', () => {
  it('reports ids that no rules text entry has', () => {
    const records: SummaryRecord[] = [{ id: 'node:nope', summary: 'x', text: LONG }];
    expect(checkSummaries(records, [fixture('node:a', LONG)]).unknown).toEqual(['node:nope']);
  });

  it('the committed summaries file has no unknown ids', () => {
    expect(checkSummaries(SUMMARIES, entries).unknown).toEqual([]);
  });
});

describe('lookup', () => {
  const records: SummaryRecord[] = [{ id: 'node:a', summary: 'Deals 2 damage.', text: LONG }];

  it('returns the summary when the stored text equals the current text', () => {
    expect(lookupSummary(records, 'node:a', LONG)).toBe('Deals 2 damage.');
  });

  it('falls back to nothing for a missing id', () => {
    expect(lookupSummary(records, 'node:b', LONG)).toBeUndefined();
  });

  it('falls back to nothing when the rules text has changed', () => {
    expect(lookupSummary(records, 'node:a', LONG_B)).toBeUndefined();
  });

});

describe('out-of-date summaries', () => {
  it('flags stale records without failing the suite', () => {
    const records: SummaryRecord[] = [{ id: 'node:a', summary: 'old', text: LONG }];
    const problems = checkSummaries(records, [fixture('node:a', LONG_B)]);
    expect(problems.stale).toEqual(['node:a']);
    expect(problems.unknown).toEqual([]);
  });

  it('prints a warning for stale summaries in the committed file', () => {
    for (const id of checkSummaries(SUMMARIES, entries).stale) console.warn(`summary out of date: ${id}`);
    expect(true).toBe(true);
  });
});

describe('worklist', () => {
  const entries3: RulesTextEntry[] = [
    fixture('node:current', LONG, 'node'),
    fixture('node:stale', LONG_B, 'node'),
    fixture('node:missing', LONG, 'node'),
    fixture('node:short', SHORT, 'node'),
    fixture('trait:t', LONG, 'trait'),
  ];
  const records: SummaryRecord[] = [
    { id: 'node:current', summary: 'ok', text: LONG },
    { id: 'node:stale', summary: 'old', text: LONG },
  ];

  it('lists long entries that are missing or out of date, never short ones', () => {
    expect(worklist(entries3, records).map((w) => w.id)).toEqual(['node:stale', 'node:missing', 'trait:t']);
  });

  it('carries id and current text', () => {
    expect(worklist(entries3, records)[0]).toEqual({ id: 'node:stale', text: LONG_B });
  });

  it('can target one source group', () => {
    expect(worklist(entries3, records, 'traits').map((w) => w.id)).toEqual(['trait:t']);
    expect(worklist(entries3, records, 'own').map((w) => w.id)).toEqual(['node:stale', 'node:missing']);
  });
});

describe('mergeSummaries (apply)', () => {
  const pool = [fixture('node:a', LONG, 'node'), fixture('node:b', LONG_B, 'node'), fixture('node:s', SHORT, 'node')];

  it('stamps the current text and keeps records it does not touch', () => {
    const existing: SummaryRecord[] = [{ id: 'node:a', summary: 'old', text: 'gone' }];
    const r = mergeSummaries(existing, [{ id: 'node:b', summary: 'Hits.' }], pool);
    expect(r).toEqual({
      ok: true,
      records: [
        { id: 'node:a', summary: 'old', text: 'gone' },
        { id: 'node:b', summary: 'Hits.', text: LONG_B },
      ],
    });
  });

  it('replaces an existing record for the same id', () => {
    const existing: SummaryRecord[] = [{ id: 'node:a', summary: 'old', text: 'gone' }];
    const r = mergeSummaries(existing, [{ id: 'node:a', summary: 'New.' }], pool);
    expect(r.ok && r.records).toEqual([{ id: 'node:a', summary: 'New.', text: LONG }]);
  });

  it('rejects unknown ids, summaries over 80 characters and short entries', () => {
    expect(mergeSummaries([], [{ id: 'node:nope', summary: 'x' }], pool).ok).toBe(false);
    expect(mergeSummaries([], [{ id: 'node:a', summary: 'x'.repeat(81) }], pool).ok).toBe(false);
    expect(mergeSummaries([], [{ id: 'node:s', summary: 'x' }], pool).ok).toBe(false);
  });

  it('rejects duplicate ids in one batch', () => {
    const r = mergeSummaries(
      [],
      [
        { id: 'node:a', summary: 'one' },
        { id: 'node:a', summary: 'two' },
      ],
      pool,
    );
    expect(r.ok).toBe(false);
  });
});

describe('summaryFor (the one screen lookup, by entry id)', () => {
  const byId = new Map(
    [fixture('node:a', LONG), fixture('node:b', LONG_B), fixture('node:s', SHORT)].map((e) => [e.id, e] as const),
  );
  const records: SummaryRecord[] = [
    { id: 'node:a', summary: 'A summary.', text: LONG },
    { id: 'node:s', summary: 'Short.', text: SHORT },
  ];

  it('returns the summary stored for the entry at its current text', () => {
    expect(summaryFor('node:a', records, byId)).toBe('A summary.');
  });

  it('gives nothing for a null id (composed or clipped text that has no entry)', () => {
    expect(summaryFor(null, records, byId)).toBeUndefined();
  });

  it('gives nothing for an unknown id', () => {
    expect(summaryFor('node:missing', records, byId)).toBeUndefined();
  });

  it('falls back to the full text (undefined) when the entry text is out of date', () => {
    const stale: SummaryRecord[] = [{ id: 'node:a', summary: 'A summary.', text: LONG + ' changed' }];
    expect(summaryFor('node:a', stale, byId)).toBeUndefined();
  });

  it('gives nothing for an entry with no summary written', () => {
    expect(summaryFor('node:b', records, byId)).toBeUndefined();
  });

  it('gives nothing for rules text of 60 characters or fewer, even with a record', () => {
    expect(summaryFor('node:s', records, byId)).toBeUndefined();
  });
});
