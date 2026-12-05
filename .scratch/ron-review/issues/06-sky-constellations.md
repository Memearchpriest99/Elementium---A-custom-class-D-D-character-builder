# 06: Mouse constellations in the sky

**Spec:** ../spec.md (binding; the user decided every line must be satisfied)

**What to build:** The sky reacts to the mouse beyond the perspective shift: faint strings appear between the brighter stars nearest the mouse (the nearest stars plus their direct neighbours, 1 hop), fading in slowly and fading out as the mouse moves on. Calm, no flashing. On every sky screen.

**Blocked by:** 04 Sky is the only theme

**Status:** resolved

- [x] Strings follow the mouse with a slow fade in/out
- [x] Respects reduced-motion
- [ ] Frame cost stays smooth on the dev laptop (1440x900) (NOT measured by the implementer; check in the final visual pass) (not verified: not measured)
- [x] Test for the 1-hop neighbour selection
