# 04: Merge script that gates on pnpm check

**Spec:** ../spec.md (binding)

**What to build:** Implement point 4. Verify: make two scratch branches that merge cleanly but break the typecheck together (a duplicate import) and show the script aborts and restores the branch; then a good merge passing.

**Blocked by:** None

**Status:** resolved

- [x] Merges with --no-ff and the standard message
- [x] Aborts the merge and leaves the branch clean when pnpm check fails
- [x] docs/agents/implementers.md says to merge only through it
- [x] pnpm check passes
