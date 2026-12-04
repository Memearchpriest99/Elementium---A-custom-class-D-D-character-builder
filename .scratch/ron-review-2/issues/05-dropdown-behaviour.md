# 05: Dropdowns close on pick and are never covered

**Spec:** ../spec.md (binding; the owner decided every line must be satisfied)

**What to build:** Choosing an option closes the dropdown. The open option list is shown whole, above every other element (never clipped or covered by a box, footer or neighbouring dropdown), opening upward when there is no room below. A list taller than the window is laid out in columns instead of scrolling (no inner scrolling, see ticket 04).

**Blocked by:** None (can start immediately)

**Status:** resolved

- [x] Click, Enter and Space on an option close the list and return focus to the button
- [x] Lists open fully visible inside scroll boxes, near the footer and at the window bottom (portal + fixed placement, unit-tested in dropdownPlacement.test.ts; not verified in a real window screenshot: pnpm shot cannot open a list)
- [x] Tall lists (languages, races) show without an inner scrollbar (columns; not verified visually)
- [x] Tests
