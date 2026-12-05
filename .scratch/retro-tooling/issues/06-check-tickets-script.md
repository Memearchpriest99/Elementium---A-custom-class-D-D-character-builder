# 06: Ticket status guard in pnpm check

**Spec:** ../spec.md (binding)

**What to build:** Implement point 6 and fix every existing ticket file under .scratch/ that violates it (annotate the unticked box with "not verified" and the reason, or tick it only if you can verify it). Verify with a failing sample.

**Blocked by:** None

**Status:** resolved

- [x] Script in pnpm check, fails on resolved ticket with an unticked box lacking "not verified"
- [x] Existing tickets fixed
- [x] Failing sample shown (sample ticket with Status resolved and an unticked box: exit 1, message names file:line; unit tests in src/tooling/checkTickets.test.ts)
- [x] pnpm check passes
