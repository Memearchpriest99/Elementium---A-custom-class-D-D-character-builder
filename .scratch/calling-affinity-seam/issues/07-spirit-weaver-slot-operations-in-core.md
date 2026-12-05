# 07: Spirit and Weaver slot operations move to core

**What to build:** Setting a Spirit pick or Weaver Deepening slot is a pure core operation; the step handlers only call it. The open slot writes only its own index, and clearing clears the later slots.

**Blocked by:** None (can start immediately)

**Status:** resolved (merged on branch calling-affinity-seam)

- [ ] One pure operation per Spirit pick and Weaver Deepening slot, tested through the legality step (not verified: box was never ticked when resolved; not re-checked)
- [ ] Clearing a slot clears the later slots (not verified: box was never ticked when resolved; not re-checked)
- [ ] Handlers in the step set nothing beyond calling the operations (not verified: box was never ticked when resolved; not re-checked)
- [ ] Existing picker tests stay green (not verified: box was never ticked when resolved; not re-checked)
- [ ] Tests need no React rendering (not verified: box was never ticked when resolved; not re-checked)
