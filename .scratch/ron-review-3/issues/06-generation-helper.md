# 06: Generation helper program (ONNX Runtime, DirectML and CPU)

**Spec:** ../spec.md (binding; the owner decided every line must be satisfied)

**What to build:** A small helper program shipped with the app as a Tauri sidecar. It takes a prompt, negative prompt, seed and tier, runs the model with ONNX Runtime on DirectML (any Windows GPU) or CPU, reports progress, writes a PNG and can be cancelled. It reads the model from the app data folder.

**Blocked by:** 05 Model optimisation

**Status:** ready-for-agent

- [ ] Produces a 512x640 portrait from a prompt on GPU and on CPU
- [ ] Progress events and cancel work
- [ ] Packaged as a sidecar in the Tauri build; app launches it
- [ ] Output checked against the reference pipeline (viewed)
