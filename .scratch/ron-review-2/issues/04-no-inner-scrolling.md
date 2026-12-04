# 04: No scrolling inside boxes: boxes grow, the page scrolls

**Spec:** ../spec.md (binding; the owner decided every line must be satisfied)

**What to build:** No element inside the UI scrolls on its own except the tree canvas (pan and zoom). Today scroll-frame, Background cards, Race, the play screen and two rules in `styles.css` set `overflow: auto`. A box that is too small grows taller instead; textareas grow with their text; only the page scrolls. Fix the layouts that relied on inner scrolling (for example the Race sub-pages and trait lists).

**Blocked by:** 02 New dark-blue scroll design

**Status:** resolved

- [x] No `overflow: auto/scroll` on any element except the tree canvas (a test or lint check asserts it)
- [x] Every builder step and the play screen reachable by page scroll alone at 1000x650 and 1440x900
- [x] Nothing is cut off or hidden at either size
