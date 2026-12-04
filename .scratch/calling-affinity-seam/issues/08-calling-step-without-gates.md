# 08: Calling step without gates or name branches

**What to build:** The Calling step holds no level numbers and no Calling-name branches for rules: it reads the view-models and the shared constants, including Bolts per action.

**Blocked by:** 05 (Contract: remove the old Affinity functions), 06 (Master step is a complete view-model), 07 (Spirit and Weaver slot operations move to core)

**Status:** resolved (merged on branch calling-affinity-seam)

- [ ] No level gate or hard-coded level literal remains in the step
- [ ] Bolts per action in the step comes from the same constant the sheet uses
- [ ] No Calling-name branch for a rule remains
- [ ] Rendered-step tests assert behaviour and pass
- [ ] pnpm check passes
