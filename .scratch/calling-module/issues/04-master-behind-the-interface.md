# 04: Master behind the Calling interface

**What to build:** The Master implementation answers everything the spec puts behind the interface for a Master: the sub-elements its element offers and each sub-element's Imprints, its level gates (sub-element at 3, Rite and Imprint at 10), the clearing of its own stale choices (including the Rite tied to its sub-element), its open choices (sub-element, Imprint; moved out of the validator, which built them inline), and its sheet and PDF entries in level order. The legality step and the validator ask the Master implementation instead of branching; the sheet and the PDF get the Master's entries through the interface; the Master part of the Calling step renders the options, gates and labels it returns. Master tests run through the interface. Spec: `.scratch/calling-module/spec.md`.

**Blocked by:** 02 (The Rite belongs to its sub-element), 03 (The Calling interface: name, description and class prose)

**Status:** done

- [x] The legality step, the validator, the sheet, the PDF and the Calling step get every Master answer from the Master implementation; none of them checks for a Master to decide a Master rule
- [x] Switching away from Master still clears all Master choices, named in the message (legality tests unchanged in meaning)
- [x] The Master's open choices and entries read as before (sheet/PDF export test and validation tests green)
- [x] The Master Calling tests go through the interface; tests of helpers that became internal are rewritten or removed
- [x] `pnpm check` and the full test suite pass

## Comments

Done 2026-11-24 on the `calling-module` integration branch in commit 0385819; review fixes for the whole module in 257e8d8.
