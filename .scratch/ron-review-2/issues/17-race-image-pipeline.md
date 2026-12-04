# 17: Race portraits in the app: crop, manifest, Custom Lineage

**Spec:** ../spec.md (binding; the owner decided every line must be satisfied)

**What to build:** Race cards show a colored face portrait (a face-focused crop of any portrait, even full-body like `assets/high elf.jpeg`) from one manifest. Move `assets/high elf.jpeg` (Elf) and `assets/gith.jpeg` (Gith) in, use `assets/custom lineage.jpeg` for Custom Lineage, remove the old engraving/silhouette images and their attribution entries, subraces use the parent image, and a race with no image yet falls back cleanly. A test lists the main races without an image.

**Blocked by:** None (can start immediately)

**Status:** resolved

- [x] Elf, Gith and Custom Lineage show the owner's images, face-cropped
- [x] Old art deleted; the manifest is the single list
- [x] Test reports the missing races
- [x] Screenshot of the Race page viewed
