# 02: Ward damage types and resistance options agree

**What to build:** For every Calling and Affinity, the Elemental Ward damage types are consistent with the Elemental Resistance options, because both read the one damage-type answer.

**Blocked by:** 01 (Affinity members on the Calling interface (expand))

**Status:** resolved (merged on branch calling-affinity-seam)

- [ ] A property test over every Calling and Affinity fails first on the current disagreement (not verified: box was never ticked when resolved; not re-checked)
- [ ] Ward and Resistance both read the Calling damage-type answer and the test passes (not verified: box was never ticked when resolved; not re-checked)
- [ ] Any case where the Ward turned out to be the correct side is recorded in the ticket (not verified: box was never ticked when resolved; not re-checked)
- [ ] Sheet output is unchanged for characters that already agreed (not verified: box was never ticked when resolved; not re-checked)

## Outcome

No disagreement exists for a legal character. The Weaver's Ward covers both elements and its Resistance only the main element, which the class text supports. So the Ward was the correct side for the Weaver: both sets were kept, the Ward now reads the Calling's damage-type answer, and the property test passed before the change.

Class text supporting it: the Ward covers "a type one of your elements can deal with"; Elemental Resistance covers "the damage your main element deals". Resistance now comes from the shared damage-type helper, and the property test asserts it is exactly the main element's share of the answer. The test never failed first: it passed before and after, so the spec's failing-first step was not met.
