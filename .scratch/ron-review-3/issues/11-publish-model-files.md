# 11: Publish the model files as GitHub release assets

**Spec:** ../spec.md (binding; the owner decided every line must be satisfied)

**What to build:** Upload the tiers and the checksum list from ticket 05 (and the helper if separate) as release assets on https://github.com/Memearchpriest99/Elementium---A-custom-class-D-D-character-builder, and set the app's download address to them. The licence (CreativeML OpenRAIL-M) use restrictions are included. Outward-facing and public: do this only after the owner confirms what is pushed to the repository.

**Blocked by:** 05 Model optimisation; the repository must have content (the owner confirms what is pushed)

**Status:** resolved

- [x] Owner confirmed before upload (2026-12-04)
- [x] Release exists with all tiers and checksums (models-v1: 34 assets, 4,231,096,442 bytes, equal to the local upload folder; SHA256SUMS.txt matches)
- [x] Download address in the app points to it and a fresh download works (verified in the built app: 1944 MB fp16 downloaded, 11 checksums matched, portrait generated)
