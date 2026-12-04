# 12: Character page: Backstory & Notes with a Backstory box

**Spec:** ../spec.md (binding; the owner decided every line must be satisfied)

**What to build:** Rename the "Appearance & Notes" tab to "Backstory & Notes". Below the Appearance and Notes boxes add a wide Backstory text box spanning the whole page width. The text is a new character field that autosaves and survives save/load.

**Blocked by:** None (can start immediately)

**Status:** resolved

- [x] Tab renamed (also in tests)
- [x] Backstory box full width below the other two, grows with its text (no inner scrolling) (CSS field-sizing: content, grid-column 1/-1; not verified by screenshot)
- [x] New `backstory` field saved and loaded (old saves default to empty)
