# 35: Editable current HP

**Spec:** ../spec.md (binding; the user decided every line must be satisfied)

**What to build:** The user can type current HP (Enter or blur commits, clamped 0..max, temporary HP untouched); a lower value plays the damage glow, a higher value plays the heal glow.

**Blocked by:** 34 Damage and Heal glow

**Status:** resolved

- [x] Input commits correctly
- [x] Direction decides the animation
- [x] Tests
