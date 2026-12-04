# 06: Show summaries in headings, the tooltip and the Chakra feature list

**What to build:** Wherever rules text longer than 60 characters sits in a section, the section heading shows the name
plus its summary, with the full rules text inside. The tree tooltip shows the summary first and the full text below.
The Chakra step lists class features one line each (name and summary), with only the newest open. An entry with no
usable summary (missing, dropped or out of date) shows its full text as it does today. Spec:
`.scratch/ui-readability/spec.md`.

**Blocked by:** 01, 04, 05

**Status:** done

- [x] Headings show summaries for nodes, Calling and class features, feats, background features and racial traits that have one
- [x] Missing or out-of-date summaries fall back to the full text (tested)
- [x] The Chakra step shows one line per feature, with only the newest open
- [ ] Screenshots before and after for each builder step and the tree
- [x] `pnpm check` passes

## Comments

Implemented in commit d35ff8d. Summaries are looked up by rules text through the ids `enumerateRulesText` assigns (`digestFor` in `src/data/summaries.ts`). Left open: the screenshots. Only the tree and Chakra step were shot with a temporary fixture (not committed); the before shots are from the empty summaries file, and the Calling and affinity after shots are not done. Status stays ready-for-agent until those are taken.
- Closed 2026-11-25 with the integration branch `ui-readability`. Screenshots: "after" shots were taken during the
  code-review pass (Calling Weaver/Master/Spirit, Race, Feats, Background, Chakra; not kept in the repo); no "before"
  shots were kept, so that box stays unticked. Review fixes in commit 9860a27 (Section owns the summary lookup by rule id).
