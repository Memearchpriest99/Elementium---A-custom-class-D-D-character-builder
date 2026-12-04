# 09: Chakra node picks stored on the character

**Spec:** ../spec.md (binding; the owner decided every line must be satisfied)

**What to build:** Two nodes ask the player for a character choice: Student of the Elements (one skill of your choice) and Tool Mastery (a skill or tool you are proficient in, doubled). Store a pick per node on the character, with its clearing rule in `makeLegal` and its check in `staleChoices` (a pick disappears when its node is removed; Tool Mastery clears when the proficiency is gone), an explicit open-choice entry in `validate.ts`, and derived proficiencies that include the picks. Other "choose" nodes are choices made in play and are not stored.

**Blocked by:** None (can start immediately)

**Status:** resolved

- [x] Pick stored per node and saved/loaded
- [x] Removing the node clears the pick; losing the Tool Mastery proficiency clears it (stale-choice tests)
- [x] An unmade pick counts as an unfilled section
- [x] Derived proficiencies and doubled bonus include the picks
