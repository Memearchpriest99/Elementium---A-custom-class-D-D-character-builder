# 06: Weaver behind the Calling interface

**What to build:** The Weaver implementation answers everything the spec puts behind the interface for a Weaver: its two mix cards, the Deepening options for each slot (first from its first element, second from its second, the third at level 14 from either), its Binding, Body and Apex by level, the clearing of its own stale choices, its open choices, and its sheet and PDF entries. The legality step, the validator, the sheet and the PDF ask it instead of branching. The Weaver part of the Calling step renders what it returns and stops trimming slots and filtering the options list itself. Weaver tests run through the interface, and the Weaver pickers DOM test keeps passing through the store's update path. The Affinity rules (a non-opposite pair, the secondary element) stay outside the interface, as the spec says. Spec: `.scratch/calling-module/spec.md`.

**Blocked by:** 03 (The Calling interface: name, description and class prose)

**Status:** done

- [x] The legality step, the validator, the sheet, the PDF and the Calling step get every Weaver answer from the Weaver implementation
- [x] The Weaver step offers exactly what the legality step keeps for each Deepening slot and the Binding
- [x] The Weaver Calling tests go through the interface; the Weaver pickers DOM test and the Weaver draft check pass
- [x] `pnpm check` and the full test suite pass

## Comments

Done 2026-11-24 on the `calling-module` integration branch in commit 89d19d8; review fixes for the whole module in 257e8d8.
