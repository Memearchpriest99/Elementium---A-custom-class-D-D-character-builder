# Portrait generator helper (ticket 06, Ron review 3)

A small Rust program, `imagegen-helper/` (crate `elementium-imagegen`, its own Cargo workspace, not part of `src-tauri`), that makes one portrait PNG with
ONNX Runtime on DirectML (any Windows GPU) or the CPU. The app ships it as a Tauri sidecar and launches it from the Rust command
`imagegen_start` (`src-tauri/src/imagegen.rs`); the TypeScript side is `src/platform/imagegen.ts`. The model tiers (fp16, int8, int4) come from
`scripts/imagegen/NOTES.md`; where the app stores them is ticket 08.

## Command line

```
elementium-imagegen --model-dir <tier folder> --prompt "..." (the app passes every value as `--flag=value`, which the parser also accepts, so a value starting with `--` is never read as a flag) --out portrait.png [--negative ".."] [--seed 7] [--steps N] [--cfg 8]
  [--size 512x640] [--provider auto|dml|cpu] [--no-warmup] [--latents f32.bin] [--ort-dll path] [--exit-on-stdin-close]
```

Defaults: provider `auto` (DirectML, falls back to the CPU with a `status` line), DPM++ 2M Karras, CFG 8, clip skip 2 (inside the text encoder
export). GPU: 512x640, 20 steps, plus a 2-step warm-up render (DirectML compiles its kernels on the first image). CPU: 384x512, 10 steps (69 s
for fp16 on the dev laptop), no warm-up. Sizes must be multiples of 64. One image per process (the model loads in 5-7 s).

## Protocol

stdout, one JSON object per line: `{"type":"progress","stage":"loading|encoding|warmup|denoising|decoding","step":n,"steps":m}`,
`{"type":"status","message":..}`, `{"type":"done","path":..,"provider":"dml|cpu","steps":..,"width":..,"height":..,"seconds":..}`,
`{"type":"cancelled"}`, `{"type":"error","message":..}` (exit code 1; 2 for bad arguments). Cancel: write the line `cancel` to stdin (checked between
steps) or kill the process; `--exit-on-stdin-close` also cancels when the parent goes away. The Tauri commands are `imagegen_start({req})` (emits
the same objects as the `imagegen` event) and `imagegen_cancel` (sends `cancel`, kills the helper after 5 s).

## Pieces and how they are checked

`tokenizer.rs` (CLIP BPE, same algorithm as `src/core/character/clipTokenizer.ts`, plus transformers' CJK spacing), `scheduler.rs` (diffusers
DPMSolverMultistep, Karras sigmas, midpoint 2nd order, final sigma zero), `rng.rs` (torch.randn on a CPU generator: mt19937 plus Box-Muller in blocks
of 16, so the same seed gives the same start noise as the Python pipeline), `pipeline.rs` (sessions, CFG loop, VAE, PNG). `imagegen-helper/tests/reference.rs`
compares them with `tests/fixtures/reference.json`, made from the tier files with transformers 4.57 and diffusers 0.35 (token ids, timesteps, sigmas, every
step of a scheduler trajectory, torch.randn of seed 7): `cargo test --release --manifest-path imagegen-helper/Cargo.toml`. These tests are not part of
`pnpm check`.

Reference image: fp16, seed 7, 512x640, 20 steps, DirectML, the elf prompt of NOTES.md. The helper and `scripts/imagegen/onnx_generate.py` give the same
face, pose, hair and background (PSNR 22.7 dB; fp16 kernels differ slightly and the difference grows over 20 steps, as between any two runtimes). Helper
timings (RTX 5060 Laptop): 15 s from start to PNG including model load and warm-up, CPU 384x512 10 steps 69 s.

## ONNX Runtime and the build

`ort` is pinned to 2.0.0-rc.12 (ONNX Runtime 1.24, the version the tiers were measured with) with `load-dynamic`: pyke's download CDN answers 403 on
some networks and the DLL has to ship anyway. `onnxruntime.dll`, `DirectML.dll` (Microsoft.AI.DirectML 1.15.4) and
`onnxruntime_providers_shared.dll` go in `src-tauri/binaries/ort/` and are bundled as the `imagegen-runtime` resource folder; the Tauri command passes
`--ort-dll`, and the helper adds the DLL folder to PATH so `DirectML.dll` is found.

`pnpm build:helper` (`scripts/build-helper.mjs`) builds the helper in release mode, copies it to
`src-tauri/binaries/elementium-imagegen-x86_64-pc-windows-msvc.exe` and downloads the DLLs from NuGet once (or copies them from `ELEMENTIUM_ORT_DIR`).
Run it before `pnpm tauri build`. If it was never run, `src-tauri/build.rs` writes an empty placeholder so the app still builds, and
`imagegen_start` rejects with "The portrait generator is not built in this copy of the app (run pnpm build:helper, ...)". The `src-tauri/binaries/`
contents are git-ignored.
