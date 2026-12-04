# 05: Start-screen button glow

**Spec:** ../spec.md (binding; the user decided every line must be satisfied)

**What to build:** On the start screen only the hovered button glows. When the mouse is not on a button the default glow is on Continue if a saved character exists, otherwise on New Character.

**Blocked by:** None (can start immediately)

**Status:** resolved

- [x] No button glows by default except the default one
- [x] Hover moves the glow to the hovered button and it returns on mouse-leave
- [x] Tests for both default cases
