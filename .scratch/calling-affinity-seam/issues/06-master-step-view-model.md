# 06: Master step is a complete view-model

**What to build:** The Master Calling step shows the Rite, its label and the Imprint options from the Master step view-model, so the UI no longer compares the level or the chosen sub-element.

**Blocked by:** None (can start immediately)

**Status:** resolved (merged on branch calling-affinity-seam)

- [ ] The Master view-model exposes whether the Rite shows, its label and the Imprint options
- [ ] The step has no Rite level or sub-element comparison for the Master
- [ ] Rendered-step tests assert what is shown below and at the Rite level
- [ ] A Master with an unchanged sub-element keeps its Rite and Imprint through other edits
