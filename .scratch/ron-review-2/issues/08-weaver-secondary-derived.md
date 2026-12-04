# 08: Weaver: the secondary element is the one not chosen as main

**Spec:** ../spec.md (binding; the owner decided every line must be satisfied)

**What to build:** The Weaver picks a pair of elements and a main element; the secondary element is always the other one of the pair. Remove the separate `secondaryElement` choice and picker everywhere (character model, Calling step, validation, stale-choice check, sheet, PDF, play header, tests); old saves load and migrate.

**Blocked by:** None (can start immediately)

**Status:** resolved

- [x] No secondary-element picker; the secondary is derived from the pair and the main
- [x] Old saves with a secondary element load and are normalised
- [x] Rules, `makeLegal`/`staleChoices`, PDF and sheet use the derived value
- [x] Tests
