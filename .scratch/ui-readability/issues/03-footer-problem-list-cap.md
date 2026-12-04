# 03: Cap the footer problem list

**What to build:** The builder footer's problem list (`ul.issues` in `src/ui/builder/Builder.tsx`) shows at most 3
lines, then a "+N more" toggle that expands the rest, so it can never push the footer buttons off screen. Spec:
`.scratch/ui-readability/spec.md`.

**Blocked by:** None (can start immediately)

**Status:** done

- [x] With 0-3 problems the list looks as it does today; with more, 3 show plus "+N more"
- [x] The toggle expands and collapses; the Export button stays visible at 1000x650
- [x] A test covers the cap
- [x] `pnpm check` passes

## Comments

Built test-first as `IssueList` (src/ui/builder/IssueList.tsx); Builder.tsx swaps in one line. Export buttons live in the header, so the cap keeps them on screen. No screenshot taken. Commit: 00aa99c.
