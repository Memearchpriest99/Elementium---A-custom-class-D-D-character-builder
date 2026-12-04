# 07: Spirit and Weaver slot operations move to core

**What to build:** Setting a Spirit pick or Weaver Deepening slot is a pure core operation; the step handlers only call it. The open slot writes only its own index, and clearing clears the later slots.

**Blocked by:** None (can start immediately)

**Status:** resolved (merged on branch calling-affinity-seam)

- [ ] One pure operation per Spirit pick and Weaver Deepening slot, tested through the legality step
- [ ] Clearing a slot clears the later slots
- [ ] Handlers in the step set nothing beyond calling the operations
- [ ] Existing picker tests stay green
- [ ] Tests need no React rendering
