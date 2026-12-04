# 05: Spirit behind the Calling interface

**What to build:** The Spirit implementation answers everything the spec puts behind the interface for a Spirit: its Light and Dark picks per level beat (3, 7, 14), the Dip mixes, Turnings and second tastes its picks and level allow, its Rank, its level gates, the clearing of its own stale choices, its open choices, and its sheet and PDF entries. The legality step, the validator, the sheet and the PDF ask it instead of branching. The Spirit part of the Calling step renders what it returns and stops re-implementing the rules itself (the pick count per beat, the second taste's side, the visibility gates on the first two picks). Spirit tests run through the interface; the sim's cross-check of the Rank and the Dip mixes keeps passing. Spec: `.scratch/calling-module/spec.md`.

**Blocked by:** 03 (The Calling interface: name, description and class prose)

**Status:** done

- [x] The legality step, the validator, the sheet, the PDF and the Calling step get every Spirit answer from the Spirit implementation
- [x] The Spirit step offers exactly what the legality step keeps: no option it shows is cleared on the next update
- [x] The Rank shown on the step, the sheet and the PDF is the same number, and the sim's Spirit cross-check passes
- [x] The Spirit Calling tests go through the interface; tests of helpers that became internal are rewritten or removed
- [x] `pnpm check` and the full test suite pass

## Comments

Done 2026-11-24 on the `calling-module` integration branch in commit 53e3bc5; review fixes for the whole module in 257e8d8.
