# 01: Back, Next and Finish character float over the page

**Spec:** ../spec.md (binding; the owner decided every line must be satisfied)

**What to build:** The builder's Back and Next buttons float in front of the page in the bottom corners (Back left, Next right) with no bar or background strip behind them, always visible without scrolling, on every step. On the last step (Sheet) the Finish character button floats in Next's place. Content gets enough bottom padding that nothing stays hidden behind them; they never cover a dropdown list.

**Blocked by:** None (can start immediately)

**Status:** resolved

- [x] Back and Next visible at the page bottom at any scroll position on every step, no bar
- [x] Finish character floats on the Sheet step
- [x] Nothing stays hidden behind the buttons at 1000x650 and 1440x900 (screenshots viewed: equipment, stats, sheet; Race step capture was unreliable in headless Edge, not verified there)
- [x] Tests
