# 05: Summaries file, checks, and the draft-and-judge loop (our own content)

**What to build:** One summaries file (under `src/data/`, validated through `schemas.ts`), keyed by entry id, for
Chakra nodes (and long element variants), Calling features (Master, Weaver, Spirit), class features and, in later
tickets, 5e feats, background features and racial traits. Each record stores the summary and the rules text it was
written for. Only rules text longer than 60 characters gets a summary, and each distinct text is summarised once.

- A lookup helper returns the summary only when its stored text equals the current rules text.
- A test fails on unknown ids and on summaries over 80 characters. An out-of-date summary is a `pnpm check` warning,
  never a failure.
- A script runs the loop. A drafting agent (Sonnet) writes summaries: at most 80 characters, mechanics first, no
  flavour. A separate judge agent (Sonnet, fresh context, never sees the drafter's reasoning) checks each one against its
  rules text: nothing invented; no number, condition or action type dropped or changed; length; mechanics first. A
  failure is redrafted once with the judge's reason, then dropped. The script can target only missing or out-of-date
  entries.
- This ticket runs the loop for our own content and records the verdict counts and drops under Comments.

The owner does not review summaries by hand. See ADR `docs/adr/0001-summaries-in-one-file.md`. Spec:
`.scratch/ui-readability/spec.md`.

**Blocked by:** None (can start immediately)

**Status:** done

- [x] The summaries file and its schema exist; the generators, drafts and mirror tests are untouched
- [x] The lookup returns nothing for missing or out-of-date summaries (tested)
- [x] Unknown-id and over-80-characters checks fail the test suite; out-of-date entries only warn in `pnpm check`
- [x] The loop script drafts, judges, redrafts once and drops failures, and can target only missing or out-of-date entries
- [x] Every rules text over 60 characters in our own content has a judged summary or a recorded drop
- [x] `pnpm check` passes

## Comments

- Scope change (orchestrator's call): this ticket builds the data and tooling only. No LLM drafting or judging runs here.
  The orchestrating session runs the drafter and judge agents with `pnpm summaries todo` and `pnpm summaries apply`.
  The criterion on the drafting loop and the criterion on judged coverage stay open until those runs happen.
- Built in commit 56c6236 on branch `ticket-05`: `src/data/summaries.json` (empty), `src/data/rulesText.ts`,
  `src/data/summaries.ts`, `src/data/summaries.test.ts`, `scripts/summaries.ts`, `docs/tree-content.md` "Summaries".

- Loop run 2026-11-25 by the orchestrating session for all three batches (Sonnet drafters on 10 chunks, a fresh Sonnet
  judge per chunk, failures redrafted once and judged by another fresh judge), using `pnpm summaries todo` and
  `pnpm summaries apply`. Own content: 699 entries, 670 passed first time, 29 redrafted, 1 dropped
  (`calling:spirit:pick:3:light`: the summary read as ending all three conditions). Overall 1303 of 1305 summaries kept.
- Review pass 2026-11-25 added two Weaver intro entries: `calling:weaver:binding:intro` passed;
  `calling:weaver:deepening:intro` failed twice and is dropped (shows its full text). 1304 summaries kept in all.
