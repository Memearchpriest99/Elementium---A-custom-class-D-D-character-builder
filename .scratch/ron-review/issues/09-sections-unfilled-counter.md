# 09: Unfilled sections counter

**Spec:** ../spec.md (binding; the user decided every line must be satisfied)

**What to build:** The counter says how many sections are unfilled ("N sections unfilled"). A section counts as unfilled while it has any remaining choice (e.g. Equipment). Chakra counts as unfilled from level 2 until zero points are left; at level 1 it is locked and not counted.

**Blocked by:** None (can start immediately)

**Status:** resolved

- [x] Equipment with 4 open choices counts as one unfilled section
- [x] Chakra counts from level 2 until all points are spent
- [x] Wording reads like "N sections unfilled"
- [x] Tests
