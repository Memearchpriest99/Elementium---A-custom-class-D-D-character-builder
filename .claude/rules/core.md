---
paths:
  - "src/core/**"
  - "src/ui/builder/**"
---
A choice that depends on another choice (Calling, Affinity, level, race, background) gets its clearing rule in `makeLegal`
(`core/character/legal.ts`) and its check in `staleChoices` (`core/invariants.ts`); builder handlers only set the field
the player changed. Rules and invariants: `docs/tree-rules.md`; geometry: `docs/tree-geometry.md`; builder model:
`docs/builder-and-export.md`; class features: `docs/class-design.md`.
