# Spec: the Calling as one module

Status: ready-for-agent

## Problem Statement

Everything about a Calling (Master, Weaver, Spirit) is spread across the code. One Calling's legal picks, level gates,
stale-choice clearing, open choices, sheet and PDF entries, display label and description text each live in a
different place: the character features module, the legality step, the validator, the Calling builder step, the sheet
fields for the PDF, and a helper that finds a Calling's clause in the class prose with a regular expression. About fifty
branches on the Calling are spread over nine files. Changing one rule of one Calling (a new level gate, a renamed pick,
a new Calling feature) means finding and editing several of them, and the builder step re-implements some of the rules
itself (the Spirit's pick count and taste side, the Weaver's Deepening slot trimming, the Master step clearing the rite
when the sub-element changes).

On top of that, the code calls the Calling a "subclass" (the save field, the constants and the tree state), while the
glossary, the class document and the builder call it a Calling. Readers and agents have to translate between the two.

## Solution

Each Calling becomes one place to read and change. A shared Calling interface describes what any Calling answers, and
Master, Spirit and Weaver each implement it; the rest of the app asks the character's Calling instead of branching on
it. The legality step, the validator, the character sheet, the PDF and the Calling builder step all read the same
answers, so a Calling rule is changed once.

The code's word for the choice becomes "Calling" everywhere it means the Elementium Calling, including the save field,
with old saves migrated on load. A Master's Rite records the sub-element it was completed for, so a Master who changes
sub-element no longer keeps a Rite (and Imprint) that belonged to another one.

The Chakra tree rules (points per level, which element clumps a Calling may enter, Weaver edges and ring access) stay
where they are.

## User Stories

1. As a player, I want the Calling step to offer exactly the picks my Calling and level allow, so that I never see an option I cannot take.
2. As a player, I want a Master's sub-element choice to show that sub-element's features and Imprints, so that I choose with the full picture.
3. As a player, I want changing my Master's sub-element to clear the Rite and Imprint I completed for the old one, so that my character never claims a Rite it did not perform.
4. As a player, I want a Master whose sub-element is unchanged to keep its Rite and Imprint through other edits, so that unrelated changes never cost me choices.
5. As a player, I want the status line to name a Rite that was cleared, so that I know why my Imprint disappeared.
6. As a player, I want my Spirit's Light and Dark picks to appear one per level beat (3, 7, 14), so that I make each pick when it unlocks.
7. As a player, I want the Spirit step's Dip mix, Turning and second taste choices to follow the same rules the legality step enforces, so that the step never offers something that gets cleared a moment later.
8. As a player, I want my Spirit's Rank shown the same way on the step, the sheet and the PDF, so that the numbers agree everywhere.
9. As a player, I want my Weaver's Deepening slots to offer only features from the right element for each slot, so that my picks are always legal.
10. As a player, I want the Weaver step to show my two mix cards, my Deepening picks, my Binding and, at their levels, Body and Apex, so that I see my whole Calling in one place.
11. As a player, I want the sheet's and the PDF's Calling entries to read the same, so that my printed sheet matches the app.
12. As a player, I want the "Elemental Calling" class text and the bending text shown for my Calling only, so that I am not reading the other Callings' rules.
13. As a player, I want the Calling's display name and short description to be the same in the builder, the sheet header and the printed tree title, so that the wording is consistent.
14. As a player, I want every choice my Calling still asks for listed in the builder with its level, so that I know what is left to decide.
15. As a player, I want a save made before this change to load with my Calling, picks and Rite intact, so that I lose nothing when I update the app.
16. As a player, I want an exported character file from an older version to import correctly, so that shared characters keep working.
17. As a player, I want switching Calling to clear only the old Calling's choices and keep everything else, so that a switch costs no more than it must.
18. As the class designer, I want each Calling's rules readable in one place, so that I can check the code against the class document quickly.
19. As the class designer, I want adding a Calling feature at a new level to need one change in that Calling's module (plus its data), so that I can iterate on the class without hunting through the app.
20. As the class designer, I want a fourth Calling to be addable by writing one new implementation of the Calling interface, so that the class can grow.
21. As the class designer, I want the Calling's sheet and PDF wording produced by the Calling itself, so that a wording fix shows up everywhere at once.
22. As a maintainer, I want the code to say "Calling" wherever it means the Elementium Calling, so that the code, the glossary and the class document use one word.
23. As a maintainer, I want the 5e classes' own subclasses in the balance sim to keep the word "subclass", so that the two concepts never get confused.
24. As a maintainer, I want the builder's Calling step to only render what the Calling module returns and to set only the field the player changed, so that no legality rule lives in the UI.
25. As a maintainer, I want the legality step to ask each Calling to clear its own stale choices, so that a Calling's clearing rules sit next to its other rules.
26. As a maintainer, I want the stale-choice invariant to stay an independent check, so that it still catches a mistake in a Calling's clearing rules.
27. As a maintainer, I want the validator to ask each Calling for its open choices, Master included, so that no Calling's open choices are built inline elsewhere.
28. As a maintainer, I want one test surface per Calling (its implementation of the shared interface), so that a Calling's behaviour is tested in one place.
29. As a maintainer, I want the Calling-specific helpers that only one Calling uses to stop being exported from a shared features module, so that the interface stays small.
30. As an agent working in this repo, I want the import and naming rules to keep passing after the change, so that the guardrail stays green.

## Implementation Decisions

- **A Calling interface with three implementations.** One shared interface lists everything a caller needs from a Calling; Master, Spirit and Weaver each implement it, and a lookup returns the implementation for a character's Calling. Three implementations make the seam real, and the interface is the test surface. The rest of the app stops branching on the Calling for anything the interface covers.
- **What the shared interface holds, and what stays per Calling.** The interface holds what generic callers need: name, description, clause, clearStale, openChoices, entries, and the resistance members (resistanceOptions, otherResistances). Each Calling's own picks, gates and Rank are exports of its own file (`callingMaster.ts`: masterState, masterStep; `callingSpirit.ts`: spiritStep, spiritRank and the picks, Turning and Dip queries; `callingWeaver.ts`: weaverStep, the Deepening slots and the Binding). They are used by that Calling's builder part and tested there, because the three Callings' picks have different shapes (ordered Light or Dark beats; two Deepening slots from two elements and a third from either; a sub-element with a Rite and an Imprint). One shared shape would hide those differences.
- **What the interface covers**, per Calling:
  - its display name and short description (today a constant map plus a description map hard-coded in the builder step);
  - its clause of the shared class prose (the "Elemental Calling" feature text and the element-choice bending text), found with the same regular-expression parsing as today, now behind the Calling;
  - the picks it offers at a level and their options (Master sub-elements and Imprints; Spirit picks per beat, Dip mixes, Turnings, tastes; Weaver mixes, Deepening options per slot, Bindings);
  - its stale-choice clearing for its own fields, including its level gates;
  - its open choices, as the builder lists them;
  - its sheet and PDF entries, in level order;
  - the Calling-specific numbers the builder shows (the Spirit's Rank).
- **What stays shared**, outside the interface: the Affinity rules (one element, a non-opposite pair, or Light and Dark) and the choices that follow the Affinity (Elemental Resistance type, immunity element, class skills, second save) stay in the legality step, which already treats them across Callings; `primaryElements` and the main ability stay as they are.
- **The legality step delegates.** It keeps its order (Affinity, level and tree, then the rest) and asks the character's Calling to clear its own stale choices; a Calling the character no longer has clears all its fields (each Calling knows its own fields). The cleared report keeps naming each group.
- **The validator delegates.** It asks the character's Calling for its open choices; the Master's open choices (sub-element, Imprint) move out of the validator into the Master implementation, matching Spirit and Weaver.
- **The builder's Calling step renders.** It keeps a part per Calling where the screens genuinely differ, but each reads its options, gates and labels from the Calling module and sets only the field the player changed. The duplicated rules in the step (Spirit beats, taste side, Weaver slot trimming, Weaver "all options" filter, the Master handlers that clear the rite and Imprint) go.
- **The Rite records its sub-element.** The save stores which sub-element the Rite was completed for instead of a plain "rite done" flag. The Master's stale-choice clearing removes a Rite (and its Imprint) whose sub-element is not the current one.
- **Rename "subclass" to "Calling".** The save field, the constants (the list of Callings, their display names, the type) and the tree state's field all use "Calling". The balance sim's 5e build specs keep "subclass", because there it means a 5e class's subclass; the sim's Elementium compiler follows the rename. The rename is wide, so it goes expand–contract: introduce the new names beside the old, move callers over in batches, then remove the old names.
- **Save migration.** The save version goes up by one. Loading an older save (version 1 or 2) maps the old field to the new one and turns a set "rite done" flag into a Rite for the save's current sub-element; the dev `#char=` link and imported files go through the same loading. Saves are written in the new shape only.
- **Data stays as it is.** The Calling JSON files and their schemas do not change; the class prose keeps its "Master: … Weaver: … Spirit: …" shapes.

## Testing Decisions

- **A good test** drives behaviour through a module's interface and asserts on what a caller can observe (the picks offered, what is cleared, the open choices listed, the entries' headings and text), never on internal helpers, so that tests survive refactoring the inside of a Calling.
- **The Calling interface is the main test surface.** Each Calling gets its tests through its implementation of the shared interface; the existing Master, Spirit and Weaver Calling test files move to that interface, and tests of helpers that become internal are rewritten through it or deleted where covered (replace, don't layer).
- **The legality step and the store keep their tests.** The legality tests (including the stale-choice and save round-trip invariants) and the store-path tests must stay green unchanged in meaning; they are the regression net for the delegation. The stale-choice invariant stays independent of the Calling implementations.
- **Save migration** is tested through loading: a version-2 save with the old field and a set rite flag loads as the new shape with the Rite tied to its sub-element, and a version-1 prototype save still loads.
- **The builder step** keeps its DOM tests (the Weaver pickers test is the prior art), extended to a Master sub-element change clearing the Rite through the store's update path.
- **Prior art:** the legality step's tests (scenario per rule, plus invariants over samples), the store tests (each store path), the Weaver pickers DOM test, and the sheet and PDF export test.

## Out of Scope

- The Chakra tree rules (points per level, which element clumps a Calling may enter, Weaver edges and ring access) stay in the tree rules module.
- Replacing the class prose parsing with structured per-Calling text in the class data.
- The balance sim's legacy Elementium model and the 5e build specs' own subclass field.
- Clearing feats whose prerequisites fail, and the null-slot convention for ASI and feat picks (both logged in the status doc).
- Splitting the legality step's shared (non-Calling) parts further.

## Further Notes

- This is candidate 2 of the architecture review; it builds on the legality step from candidate 1, which every store path already runs.
- New terms used here (Calling, Affinity, sub-element, Rite, stale choice, open choice) are in the glossary.
- The reviewer's coding standards already require builder handlers to set only the field the player changed and every dependent choice to have a clearing rule plus an invariant check; this spec makes the Calling step meet the first.
