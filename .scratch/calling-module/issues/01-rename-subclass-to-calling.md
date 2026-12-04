# 01: Rename subclass to Calling, with a save migration

**What to build:** Wherever the code means the Elementium Calling (Master, Weaver, Spirit), it says "Calling": the character's save field, the list of Callings, their display names, the type, and the tree state's field. The save version goes up by one; loading an older save (the version-1 prototype shape or version 2) maps the old field to the new one, so autosaves, imported files and the dev `#char=` link keep their Calling. Saves are written in the new shape only. This is a mechanical rename with no behaviour change: the compiler points at every site, so it lands as one change rather than in batches. The balance sim's 5e build specs keep their own `subclass` field, because there it means a 5e class's subclass; the sim's Elementium compiler follows the rename. Spec: `.scratch/calling-module/spec.md`.

**Blocked by:** None (can start immediately)

**Status:** done

- [x] No identifier, field or type outside the sim's 5e build specs uses "subclass" for the Elementium Calling; the glossary term Calling is used instead
- [x] A version-2 save and a version-1 prototype save load with the same Calling they were saved with (tested through loading)
- [x] A save written after the change round-trips (the legality invariant's save check stays green)
- [x] The 5e build specs and their JSON still say `subclass`, and the sim suites pass unchanged
- [x] Docs that name the code field or constants (tree rules, builder and export, CLAUDE.md where it names them) use the new names
- [x] `pnpm check` and the full test suite pass

## Comments

Done 2026-11-24 on the `calling-module` integration branch in commit 13b64f5; review fixes for the whole module in 257e8d8.
