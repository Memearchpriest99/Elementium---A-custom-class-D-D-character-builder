# 08: Implementer prompt template in docs

**Spec:** ../spec.md (binding)

**What to build:** Implement point 8 after 02, 03 and 04 are merged so the template mentions pnpm shot --serve, the e2e recipe and the merge script. Include the model/tdd/verify/finish/report boilerplate used in this session (see the previous prompts in the transcript summary at .scratch/retro-tooling/spec.md and the existing docs/agents/implementers.md). Verify by reading it back as a new agent would and checking every command named exists.

**Blocked by:** 02, 03, 04

**Status:** resolved

- [x] Template in docs/agents/implementers.md, every named command exists (pnpm check, check:rust, shot --serve, scripts/cdp.mjs, merge-ticket.mjs and docs/agents/e2e-tauri.md all exist)
- [x] No duplicated rules left in that file (the template points at the rules above instead of repeating them)
- [x] pnpm check passes
