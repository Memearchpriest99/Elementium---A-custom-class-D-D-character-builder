# 04: Portrait prompt builder and Appearance word budget

**Spec:** ../spec.md (binding; the owner decided every line must be satisfied)

**What to build:** Pure logic plus the counter UI. Build the prompt from the character: race mapped to the nearest trained race (reuse scripts/imagegen/race-prompts.json), background mapped to the nearest trained class word (Acolyte to Cleric, Criminal to Rogue and so on; the model knows 29 races and 15 classes, see scripts/imagegen/NOTES.md), then the Appearance text uncut. Include a CLIP tokenizer in the app and a live "N words left" counter in the Appearance box from the real token budget (77 minus the fixed share); typing stops at the limit; text already over the limit is kept, shown over the limit, and disables generation.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] Every race and background maps to a trained race/class word (test over all of them)
- [ ] Token count matches the reference CLIP tokenizer on sample prompts
- [ ] Counter shown in the Appearance box; typing stops at the limit; over-limit old text kept and flagged
- [ ] Tests
