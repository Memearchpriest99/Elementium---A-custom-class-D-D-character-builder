# 15: Weaver background animated

**Spec:** ../spec.md (binding; the owner decided every line must be satisfied)

**What to build:** The Weaver Calling background moves with the same vibrant animation level as Master and Spirit, in its own look (its two-element weave).

**Blocked by:** 14 Calling page: animation fills the whole tab area

**Status:** resolved

- [x] Visibly animated, vibrant, in the Weaver palette (CSS motion; still frame viewed, motion itself not watched live)
- [x] Reduced motion shows a still frame (test-covered)
- [x] Text readable (screenshot viewed); frame cost: CSS transform/opacity/dash animations on ~40 SVG nodes, no JS
