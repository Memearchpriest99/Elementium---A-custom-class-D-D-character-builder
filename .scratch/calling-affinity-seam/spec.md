# Spec: Affinity behind the Calling, and a Calling step that holds no rules

Status: ready-for-agent

## Problem Statement

The Affinity rules (which elements a Calling draws on, how the Affinity is labelled, the main ability, how an illegal Affinity is settled, and the damage types the elements carry) are answered by repeated Calling-name branches in about fifteen places across the character model, the legality step, the tree rules, the derived stats, the PDF, the review sheet, the play header and the tree. The Calling interface documents this as a gap. The branches have already drifted: the Elemental Ward's damage types and the Elemental Resistance options can disagree for the same character.

Separately, the Calling builder step re-derives rules the core already owns. It re-checks level gates (Rite, Body, Apex and a hard-coded level for Bolts per action), branches on the Calling's name, and its Spirit and Weaver handlers implement the ordered-slot rule (the open slot writes only its own index, clearing a slot clears the later ones). That is a legality rule sitting in a handler.

## Solution

Each Calling answers the Affinity questions through the Calling interface, and every consumer asks the character's Calling instead of branching. The Elemental Ward and the Elemental Resistance read one damage-type answer, so they cannot disagree.

The Calling step becomes a layer that only displays: each Calling's step view-model says what to show (including the Master's Rite, its label and its Imprint options), the ordered-slot rules live in core as pure operations, and the step reads shared constants instead of its own level numbers.

The Chakra tree rules, the sim's own copy of the Affinity mapping, and the independent invariant oracle are unchanged.

## User Stories

1. As a player, I want my sheet, PDF and play header to name my Affinity the same way, so that I never see two different descriptions of one character.
2. As a player, I want the damage types of my Elemental Ward to match the damage types my Elemental Resistance offers, so that the sheet never contradicts itself.
3. As a player, I want a Master's Affinity to be the single element I chose, so that the sheet lists only that element's damage types.
4. As a player, I want a Weaver's Affinity to be my two non-opposite elements, so that both appear on the sheet and in the tree.
5. As a player, I want a Spirit's Affinity to be fixed Light and Dark, so that I never have to choose it.
6. As a player, I want an illegal Affinity (for example opposite Weaver elements) to be settled the same way wherever I change it, so that the result is predictable.
7. As a player, I want my main ability to follow my Calling and Affinity, so that the Stats step and the sheet agree.
8. As a player, I want the Master step to show my Rite, its label and the Imprint options for my sub-element, so that I choose with the full picture.
9. As a player, I want a Master below the Rite level to see no Rite controls, so that I am not offered what I cannot take.
10. As a player, I want the Spirit's picks to be set one slot at a time, so that picking a slot never rewrites an earlier one.
11. As a player, I want clearing a Spirit pick to clear the later picks, so that I never hold a pick that depends on a cleared one.
12. As a player, I want the Weaver's Deepening to follow the same ordered-slot rule, so that both Callings behave alike.
13. As a player, I want the Calling step to show the same Bolts per action number the sheet shows, so that the two never differ.
14. As a player, I want changing my Calling to leave no stale choice behind, so that my character stays a Legal character.
15. As a player, I want the status line to keep naming cleared choices, so that I know what changed.
16. As a player, I want the PDF output to be unchanged by this work, so that my printed sheets stay valid.
17. As a DM reading a sheet, I want the affinity line and damage types to read the same on the review sheet, the PDF and the play screen, so that I can trust any one of them.
18. As a maintainer, I want one place to read a Calling's Affinity rules, so that a rule change is one edit.
19. As a maintainer, I want to add a new Calling by writing one module, so that I do not hunt for branches.
20. As a maintainer, I want the Calling step to hold no level numbers, so that a gate change in core cannot leave the step stale.
21. As a maintainer, I want slot rules testable without rendering React, so that the tests are fast and precise.
22. As a maintainer, I want the three duplicated capitalisation helpers merged, so that casing is consistent.
23. As a maintainer, I want the old Affinity functions removed once nothing uses them, so that there is one source of truth.
24. As a maintainer, I want the Calling interface's docs to describe the Affinity members, so that the documented gap is gone.
25. As an agent, I want each change to land with the existing tests passing, so that I can work one ticket at a time.

## Implementation Decisions

- The Calling interface gains Affinity members: the primary elements, the affinity label, the main ability, how an illegal Affinity is settled, and the damage types. Each Calling implements them once. Callers ask for one Calling's implementation or loop over all of them; they never branch on the Calling's name for these answers.
- The migration is expand, migrate, contract. The old Affinity functions first delegate to the Calling, so nothing breaks while consumers move over, and are deleted only when no caller remains.
- The Elemental Ward and the Elemental Resistance read the same damage-type answer. This is the one intended behaviour change: where they disagreed, the Resistance option set is the reference unless the failing test shows the Ward was right, in which case record that in the ticket.
- The Master step view-model exposes whether the Rite shows, its label and the Imprint options; the step stops comparing the character's level or sub-element itself. The Spirit and Weaver step view-models already work this way and are the pattern.
- The ordered-slot rule moves into core as pure operations on a character, one per Spirit pick and Weaver Deepening slot. Handlers in the step call them and set nothing else. Legality (the clearing of later slots) stays owned by the legality step.
- The Calling step reads shared level constants (including Bolts per action) from the features module, not literals.
- The rule in the core instructions holds: a choice that depends on another choice gets its clearing rule in the legality step and its check in the stale-choice oracle; builders set only the field the player changed.
- The sim's own copy of the Affinity mapping is out of scope, because the UI may import only the sim's profile.
- Docs: the Calling interface comment, the builder-and-export doc and the status doc are updated when the contract ticket lands.

## Testing Decisions

- A good test asserts external behaviour (what a Calling answers, what a legal character looks like, what the step shows), not which module computed it.
- Seams: (1) the legality step and stale-choice oracle in core, (2) the Calling interface through the implementation lookup, (3) the rendered builder step. No new seam is introduced.
- Affinity answers are tested per Calling at the interface. The Ward and Resistance agreement is a property over every Calling and Affinity, written failing first.
- The slot operations are tested through the legality step, not through React.
- The Calling step keeps its existing rendered-step tests; they assert behaviour, never gate numbers.
- Prior art: the Calling implementation tests, the affinity label tests, the legality tests and the Spirit and Weaver picker tests.
- PDF and sheet output is checked unchanged by existing field tests.

## Out of Scope

- The sim's Affinity mapping.
- A single description for every dependent choice, validation per step, one summary for all renderers, and folding the small pass-through modules. These were separate candidates.
- Any change to Chakra tree rules or geometry.
- Changing the independent oracle's role.

## Further Notes

- Builds on the earlier Calling-module spec, which introduced the Calling interface.
- The Calling interface's own comment names the Affinity rules as outside the module; ticket 05 removes that note.
- Tickets: 01 to 08 in the issues directory. 01, 06 and 07 start immediately; 02, 03 and 04 follow 01; 05 follows 03 and 04; 08 follows 05, 06 and 07.
