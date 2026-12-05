# 05: Contract: remove the old Affinity functions

**What to build:** Once nothing calls the delegating originals, they are deleted and the documentation stops saying the Affinity rules live outside the Calling module.

**Blocked by:** 03 (Core consumers use the Calling Affinity answers), 04 (Export and UI consumers use the Calling Affinity answers)

**Status:** resolved (merged on branch calling-affinity-seam)

- [ ] The old Affinity functions are gone and no caller remains (not verified: box was never ticked when resolved; not re-checked)
- [ ] The Calling interface comment describes the Affinity members (not verified: box was never ticked when resolved; not re-checked)
- [ ] The builder-and-export doc and the status doc are updated (not verified: box was never ticked when resolved; not re-checked)
- [ ] pnpm check passes (not verified: box was never ticked when resolved; not re-checked)
