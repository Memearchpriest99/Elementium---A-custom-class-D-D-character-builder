# 09: Remember the JSON path and save a PNG beside it

**Spec:** ../spec.md (binding; the owner decided every line must be satisfied)

**What to build:** The app remembers the character's JSON file path from Save and Load. A function saves an image as name.png next to that file and puts the same picture into the character's portrait field; if the character has no file yet it asks the user to save first.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] File path tracked after Save and Load and cleared for a new character
- [ ] PNG written beside the JSON, picture also in the portrait field
- [ ] No file yet: asks to save first, then continues
- [ ] Tests
