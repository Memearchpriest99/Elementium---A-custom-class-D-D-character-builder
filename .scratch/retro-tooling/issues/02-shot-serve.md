# 02: pnpm shot --serve and wrong-server detection

**Spec:** ../spec.md (binding)

**What to build:** Implement point 2. Verify: run two worktrees or two ports at once and show that --serve gets the right pages, and that without --serve a foreign server on 1420 gives the clear error.

**Blocked by:** None

**Status:** resolved

- [x] --serve starts and stops Vite on a free port
- [x] Foreign server on 1420 detected with a clear message
- [x] scripts/shot.mjs help updated; docs/agents/implementers.md line
- [x] pnpm check passes
