# Local image generation (Dungeons-and-Diffusion) notes

Ticket 18, Ron review 2. Written 2026-12-04.

## Where things live (all kept, never delete)

- Durable home: `C:\Users\guych\Desktop\programming\elementium-image-gen\` (outside the repo)
  - `model\D&Diffusion3.0_Protogen-fp32.safetensors` (2.13 GB, the newest model), `model\config\` (tokenizer + component configs from the HF repo)
  - `venv\` (Python 3.11): diffusers 0.35.2, transformers 4.57.6 (transformers 5 breaks `clip_skip`), huggingface_hub 0.36, accelerate.
  - `scripts\generate.py`, `scripts\test_generate.py`, `out\` (generated images, not committed)
- Repo copy of the scripts and these notes: `scripts/imagegen/` (no weights; weights are git-ignored).

## PyTorch reuse (no new torch downloaded)

The machine already had torch `2.14.1+cu130` (CUDA 13.0, supports Blackwell sm_120) in
`C:\Users\guych\Desktop\programming\blueboat\blueboat SLAM\.venv` (Python 3.11.9). torch.cuda.is_available() is True and an fp16
matmul runs on the RTX 5060 Laptop GPU. The new venv exposes it read-only through a `.pth` file
(`venv\Lib\site-packages\blueboat_torch.pth`) instead of installing a second 3 GB copy. If the blueboat venv is deleted, run
`pip install torch --index-url https://download.pytorch.org/whl/cu128` in the new venv and delete the .pth file.
llama.cpp and ollama are text runtimes and cannot run Stable Diffusion; they do not help here.

## Usage

```
venv\Scripts\python.exe scripts\generate.py "<prompt>" -o out\name.png [--seed 7] [--steps 25] [--cfg 8] [--size 512x640] [--negative "..."]
venv\Scripts\python.exe scripts\test_generate.py      # smoke test, about 30 s
```

Speed on the RTX 5060 Laptop (8 GB, fp16): model load 11-19 s, 512x640 at 25 steps = 7.7 s (about 4.5 it/s). Set
`ELEMENTIUM_IMAGEGEN_HOME` to use another folder. The safety checker is disabled (it is a false-positive filter for NSFW and is not needed for faces).

## Model card facts (0xJustin/Dungeons-and-Diffusion)

- Base: Stable Diffusion 1.x finetune; the new version `D&Diffusion3.0_Protogen` is finetuned from Protogen. Works above 512x512.
- Trained species (new version): aarakocra, aasimar, air_genasi, centaur, dragonborn, drow, dwarf, earth_genasi, elf, firbolg,
  fire_genasi, gith, gnome, goblin, goliath, halfling, human, illithid, kenku, kobold, lizardfolk, minotaur, orc, tabaxi, thrikreen,
  tiefling, tortle, warforged, water_genasi. Not trained: half-elf, half-orc, genasi (as plain "genasi"), shifter, changeling, owlin,
  and other newer lineages; describe those from the nearest trained race.
- Trained classes: Artificer, Bard, Barbarian, Cleric, Fighter, Druid, Monk, Paladin, Rogue, Ranger, Sorcerer, Warlock, Wizard, Noble, Townsperson.
- Dataset (`0xJustin/Dungeons-and-Diffusion`, about 1200 PNGs) captions are the plain form `Picture of a <race> <class>`, so the trigger is simply the race
  word (underscore form for genasi, e.g. `air_genasi`) plus an optional class. No special trigger token is needed.
- Author tips: negative prompts `elf ears` and `horns` reduce bleed-through between races; aarakocra can come out as plain birds and centaurs as
  horses; tiefling horns are hard to rein in. Card example settings: DPM++ 2M Karras, CFG 10, clip skip 2, 20 steps (the script uses Karras DPM++ and clip skip 2).
- Good portrait prompt shape (card): `portrait (painting) of tabaxi, closeup, D&D, fantasy, intricate, elegant, highly detailed, artstation, concept art, sharp focus, (brush strokes), art by ...`.
  Our test prompt: `close-up face portrait of an elf, D&D, fantasy, detailed face and eyes, pointed ears, colored digital painting, realistic, sharp focus, art by Greg Rutkowski` (seed 7).
- Other files in the repo (model16000.ckpt, model30000.ckpt, DnD_Classes_and_Species.ckpt) are older versions; only the Protogen fp32 safetensors was downloaded.

## Licence and attribution

CreativeML OpenRAIL-M (the model card header). Allows commercial and non-commercial use and redistribution of outputs; the use restrictions
(no illegal, harmful, deceptive or discriminatory use) must be passed on if the weights are redistributed. Generated images are the
user's, with no attribution required by the licence, but credit is courteous: "Portraits generated with Dungeons-and-Diffusion by
0xJustin (CreativeML OpenRAIL-M), finetuned from Protogen and Stable Diffusion". The weights are not shipped with the app. The training
images are community D&D art; the dataset card gives no licence.


## ONNX tiers (ticket 05, Ron review 3, 2026-12-04)

Scripts (all in `scripts/`, run with the venv python; `pip install onnx onnxruntime-directml onnxscript onnxconverter-common` was added to the venv):
`onnx_export.py` (torch -> ONNX, fp16 or fp32 via `ELEMENTIUM_ONNX_DTYPE`), `onnx_consolidate.py` (one external data file per model),
`onnx_quantize.py int8|int4`, `onnx_generate.py` (the pipeline on ONNX Runtime: DirectML or CPU, DPM++ Karras, clip skip 2),
`compare_tiers.py` + `montage.py` (same seeds in every tier), `cpu_profile.py`, `make_release.py` (release folder + SHA256SUMS),
`quant_logic.py` + `test_quant_logic.py` (pure helpers and their unit tests: `venv\Scripts\python.exe scripts\test_quant_logic.py`).
Models land in `onnx/<tier>/{text_encoder,unet,vae_decoder,tokenizer,scheduler}`; upload-ready copies, `manifest.json` and `SHA256SUMS.txt`
(sha256sum format, per tier and combined) are in `C:\Users\guych\Desktop\programming\elementium-image-gen\release\` (weights are not in git).

Export details: the text encoder wrapper returns `hidden_states[-3]` + final layer norm (that is what diffusers `clip_skip=2` does, same as generate.py);
the UNet takes (sample, timestep, ehs) with dynamic batch/height/width; the VAE decoder includes the 1/scaling_factor. A single UNet step matches
torch to 0.016 max abs (mean |eps| 0.76). Full images are not pixel-identical to the torch pipeline (different fp16 kernels), but are the same quality.

### Tiers (sizes are the whole folder)

| Tier | Contents | Size |
|---|---|---|
| fp16 | fp16 text encoder, UNet, VAE | 1.90 GiB (2.04 GB) |
| int8 | MatMul -> MatMulNBits 8-bit (RTN, block 32), Conv weights -> int8 per output channel + DequantizeLinear + Cast, fp16 VAE | 1.08 GiB |
| int4 | UNet MatMul -> MatMulNBits 4-bit, UNet Conv as int8, **text encoder 8-bit**, fp16 VAE | 0.96 GiB |

Convolutions are about half of the UNet weights and ONNX Runtime has no 4-bit Conv, so int4 saves only 10 percent over int8; the remaining
gain from int4 is small by design. Compute stays fp16 (weights are dequantised on the fly).

### Formats tried

- INT8 (weight-only): ships. Same-seed portraits are near-identical to fp16 (elf, tabaxi, dwarf, seeds 7 and 21 viewed).
- INT4 (weight-only, text encoder 8-bit): ships as the smallest tier. Faces, eyes, ears and clothing are clean and follow the prompt, but the
  image drifts away from the fp16 image for the same seed (PSNR vs fp16 about 14 dB against 17-25 dB for int8), and on CPU at 10 steps one
  portrait got a stray pink glow on an ear tip. Judged acceptable, recommended only when 8-bit is too big or slow.
- INT4 with the text encoder also at 4-bit: **rejected**, the prompt is followed much less (the dwarf lost her beard, the elf lost the pointed pose).
- fp32-activation quantised graphs (int8-fp32, int4-fp32): **rejected**. On DirectML they hang the GPU ("887A0006 device hung"), and on the CPU they
  were only about 20 percent faster than the fp16-activation graphs; one graph per tier serves GPU and CPU.
- FP8 / NVFP4: **not measured**. ONNX Runtime DirectML and CPU (the decided runtime) have no FP8 or NVFP4 kernels for Stable Diffusion; they need
  CUDA, TensorRT or a Blackwell-specific stack that the app does not ship. INT8 already gives the same size as FP8 with near-identical output.

### Timings (RTX 5060 Laptop 8 GB via DirectML; Core Ultra 7 255H CPU; machine also busy with other work, so CPU numbers are upper bounds)

| Tier | GPU 512x640, 20 steps | GPU 512x640, 25 steps | CPU 384x512, 10 steps |
|---|---|---|---|
| fp16 | 4.95 s | 6.1 s | 44 s |
| int8 | 6.5 s | 8.1 s | 81 s |
| int4 | 6.1 s | 7.6 s | 77 s |

Targets: GPU 10 s or less per 512x640 portrait: met by every tier at 20-25 steps (model load 5-7 s, plus a few seconds of DirectML compile on the first
image after start, which the helper should warm up). CPU 90 s or less: met by every tier at 384x512 and 10 steps. At 512x640 the CPU needs about
13-19 s per UNet step for a CFG pair, so 8 steps take 104-127 s: too slow, which is why CPU uses a smaller size and fewer steps. On CPU, fp16 is the
fastest tier (the quantised tiers pay for dequantising); they only matter for download size and RAM.
Recommended defaults for the helper: DPM++ 2M Karras, 20 steps (GPU, 512x640), 10 steps at 384x512 (CPU), CFG 8, clip skip 2. First-run DirectML session
compile and first image: about 15 s extra; do a 2-step warm-up render.
