# 13: Race image assets

**Spec:** ../spec.md (binding; the user decided every line must be satisfied)

**What to build:** Find a freely licensed (public domain or CC) image for each main race (about 50), bundle them locally, and add an attribution file. Subraces map to the parent race image; races without a suitable image keep the silhouette fallback.

**Blocked by:** None (can start immediately)

**Status:** resolved

- [x] Every main race resolved to an image or an explicit fallback
- [x] License and attribution recorded for each image
- [x] No runtime network access
- [x] Total asset size noted

Notes: 31 of 64 main races have an image (29 files, about 13.9 MiB in `src/assets/races/`); the rest are listed in `fallback` of `src/data/raceImages.json`. Ticket 14 uses `raceImageUrl(raceName)` from `src/ui/builder/steps/raceImageUrl.ts` (null = silhouette). Attribution: `src/assets/races/ATTRIBUTIONS.md`.
