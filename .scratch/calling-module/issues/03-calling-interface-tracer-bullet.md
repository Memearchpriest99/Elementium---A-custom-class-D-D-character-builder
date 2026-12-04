# 03: The Calling interface: name, description and class prose

**What to build:** The tracer bullet for the Calling module. A shared Calling interface with a lookup that returns the implementation for a character's Calling, and three implementations (Master, Spirit, Weaver) that, for now, answer only three things: the Calling's display name, its short description, and its clause of the shared class prose (the "Elemental Calling" feature text and the element-choice bending text). The prose is still found with today's regular-expression parsing, now behind each Calling; the class data does not change. The builder's Calling select and description, the sheet header, the PDF and the printed tree title all read the name and description from the interface, and the Calling step reads the prose clauses from it. The constant display-name map and the description map hard-coded in the builder step go. Spec: `.scratch/calling-module/spec.md`.

**Blocked by:** 01 (Rename subclass to Calling, with a save migration)

**Status:** done

- [x] One interface, one lookup, three implementations; nothing outside the module keeps its own map of Calling names or descriptions
- [x] The Calling step, the sheet, the PDF and the printed tree show the same name and description as before
- [x] Each Calling's prose clause matches what the step shows today, tested through the interface (the existing class-prose tests move there)
- [x] The import rules and `pnpm check` pass, and the full test suite passes

## Comments

Done 2026-11-24 on the `calling-module` integration branch in commit 08b4116; review fixes for the whole module in 257e8d8.
