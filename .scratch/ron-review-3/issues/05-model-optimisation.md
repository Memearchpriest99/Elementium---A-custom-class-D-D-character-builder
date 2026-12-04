# 05: Convert and optimise the model: fp16, 8-bit, 4-bit

**Spec:** ../spec.md (binding; the owner decided every line must be satisfied)

**What to build:** Convert the Dungeons-and-Diffusion model (reference pipeline in scripts/imagegen/, model in C:/Users/guych/Desktop/programming/elementium-image-gen/) to ONNX and make three tiers: fp16 (about 2 GB), 8-bit and 4-bit. Test which quantised formats fit (INT8 / INT4 in ONNX versus FP8 / NVFP4 on this RTX 5060) by rendering the same seeds in every tier and judging the faces by eye; a tier ships only if its portraits are acceptable next to fp16. Optimise steps, scheduler and size for GPU (about 10 s or less per 512x640 portrait on the RTX 5060) and CPU (90 s or less on the Core Ultra 7 255H, fewer steps). Write notes (what was measured, which formats won, sizes) and a ready-to-upload folder of the tiers with a checksum list. Keep every script and the original model; never delete them. Reuse the PyTorch install the notes describe.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] Three tiers produced and sized; formats chosen by measurement
- [ ] Same-seed comparison images viewed; rejected tiers dropped with a reason
- [ ] GPU and CPU timings recorded against the targets
- [ ] Upload folder with checksums; notes and scripts kept and committed (no weights in git)
