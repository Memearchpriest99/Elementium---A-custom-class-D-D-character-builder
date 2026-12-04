# 02: The Rite belongs to its sub-element

**What to build:** A Master's Rite is completed for one sub-element (see the glossary). The save records which sub-element the Rite was completed for, in place of the plain "rite done" flag. When a Master's sub-element changes, the legality step clears the Rite and its Imprint because they belong to another sub-element, and the status line names what was cleared; a Master whose sub-element is unchanged keeps both through any other edit. The Master part of the Calling step only sets the field the player changed: its handlers that clear the Rite and Imprint go. The save version goes up again, and loading an older save turns a set "rite done" flag into a Rite for that save's current sub-element. The stale-choice invariant checks that a held Rite matches the current sub-element. Spec: `.scratch/calling-module/spec.md`.

**Blocked by:** 01 (Rename subclass to Calling, with a save migration)

**Status:** done

- [x] Changing a level-10 Master's sub-element through the store clears its Rite and Imprint, and the message names the Rite
- [x] Any other edit to that Master keeps its Rite and Imprint
- [x] The Master step's handlers set only the sub-element, the Rite or the Imprint the player changed
- [x] An older save with "rite done" set loads with a Rite for its sub-element; one without loads with no Rite
- [x] `staleChoices` flags a Rite held for a different sub-element, and the legality invariants stay green
- [x] `pnpm check` and the full test suite pass

## Comments

Done 2026-11-24 on the `calling-module` integration branch in commit 4e73141; review fixes for the whole module in 257e8d8.
