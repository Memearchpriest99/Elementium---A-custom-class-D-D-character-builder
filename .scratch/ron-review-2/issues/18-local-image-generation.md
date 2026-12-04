# 18: Local image generation setup (Dungeons-and-Diffusion on the RTX 5060)

**Spec:** ../spec.md (binding; the owner decided every line must be satisfied)

**What to build:** Download `0xJustin/Dungeons-and-Diffusion` from Hugging Face and run it locally on the RTX 5060 (Blackwell: needs a CUDA 12.8 PyTorch build; llama.cpp / ollama are text models and do not help, say so in the notes). Inspect the model card, its training data and trigger words: which races it was trained on, which prompt format it expects, its licence. Write notes (outside the repo source tree, under `.scratch/ron-review-2/`) and a small script that turns a prompt into a PNG. Generate one test portrait. Nothing generated or downloaded is committed except the script and notes.

**Blocked by:** None (can start immediately)

**Status:** resolved

- [x] Model downloads and runs on the GPU (speed recorded)
- [x] Notes list the trained races, trigger words, licence and what to attribute
- [x] Script writes a portrait for a prompt; one test image viewed
- [x] Model weights stay out of git (ignored)
