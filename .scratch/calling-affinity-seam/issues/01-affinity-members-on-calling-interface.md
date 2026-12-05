# 01: Affinity members on the Calling interface (expand)

**What to build:** Each Calling (Master, Weaver, Spirit) answers its primary elements, affinity label, main ability, Affinity settling and damage types through the Calling interface. The existing Affinity functions delegate to it, so every caller behaves exactly as before.

**Blocked by:** None (can start immediately)

**Status:** resolved (merged on branch calling-affinity-seam)

- [ ] Master, Weaver and Spirit each answer all five Affinity questions via the implementation lookup (not verified: box was never ticked when resolved; not re-checked)
- [ ] Per-Calling tests assert the answers, including the Weaver non-opposite rule and the Spirit fixed Light and Dark (not verified: box was never ticked when resolved; not re-checked)
- [ ] The old Affinity functions delegate and all existing tests still pass (not verified: box was never ticked when resolved; not re-checked)
- [ ] No caller changes in this ticket (not verified: box was never ticked when resolved; not re-checked)
