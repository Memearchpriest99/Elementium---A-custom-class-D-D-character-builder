# 07: Hardware check and tier choice

**Spec:** ../spec.md (binding; the owner decided every line must be satisfied)

**What to build:** Detect the graphics card, its memory and the RAM. 6 GB or more VRAM picks fp16 automatically. Otherwise offer two choices: a quantised tier on the GPU, or the CPU with an "about N minutes" estimate from a timing test on that machine. Low RAM warns but never turns the feature off. The tier can be changed later.

**Blocked by:** 06 Generation helper program

**Status:** ready-for-agent

- [ ] Detection works on this machine and falls back safely when it fails
- [ ] Under 6 GB / no GPU shows both options with the estimate
- [ ] The feature is never disabled, only warned
- [ ] Tests with faked hardware reports
