# 06: Music moves to the next song

**Spec:** ../spec.md (binding; the owner decided every line must be satisfied)

**What to build:** The music player plays the whole shuffled list in order: when a track ends it starts the next one (and loops to the start after the last). Diagnose why it stops after one song (suspect `onEnded` guard and the cross-fade state in `src/ui/Music.tsx`) and cover the fix with a test.

**Blocked by:** None (can start immediately)

**Status:** resolved

- [x] Reproduced by a failing test first
- [x] After a track ends (with and without the cross-fade) the next track plays
- [x] Pause stays paused; Next button still works
