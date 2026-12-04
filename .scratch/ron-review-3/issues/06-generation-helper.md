# 06: Generation helper program (ONNX Runtime, DirectML and CPU)

**Spec:** ../spec.md (binding; the owner decided every line must be satisfied)

**What to build:** A small helper program shipped with the app as a Tauri sidecar. It takes a prompt, negative prompt, seed and tier, runs the model with ONNX Runtime on DirectML (any Windows GPU) or CPU, reports progress, writes a PNG and can be cancelled. It reads the model from the app data folder.

**Blocked by:** 05 Model optimisation

**Status:** resolved

- [x] Produces a 512x640 portrait from a prompt on GPU and on CPU
- [x] Progress events and cancel work
- [x] Packaged as a sidecar in the Tauri build; app launches it (externalBin + Tauri command `imagegen_start`; `pnpm tauri build --no-bundle` builds and puts the helper beside the exe; the NSIS installer and a launch from the running GUI were not exercised, the UI is ticket 08)
- [x] Output checked against the reference pipeline (viewed)

**Notes:** see docs/imagegen-helper.md. fp16, seed 7: GPU 15 s start to PNG, CPU 384x512 10 steps 69 s. Viewed against onnx_generate.py (same face and pose, PSNR 22.7 dB).
