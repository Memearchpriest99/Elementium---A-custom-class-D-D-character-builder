# 03: Background page: the chosen card stays in view

**Spec:** ../spec.md (binding; the owner decided every line must be satisfied)

**What to build:** The Background page is a list on the left and the chosen background's card in a column on the right that stays pinned (sticky) while the page scrolls down the list. A card taller than the window scrolls with the page instead of being cut off.

**Blocked by:** None (can start immediately)

**Status:** resolved

- [x] Choosing a background far down the list keeps its card in view while scrolling (sticky column; scrolled state not screenshotted, headless shot cannot scroll: not verified visually)
- [x] A tall card is never cut off (`stickyTop` gives a negative top; unit-tested, not verified visually)
- [x] Works at 1000x650 and 1440x900 (screenshots viewed, top-of-page state)
- [x] Tests
