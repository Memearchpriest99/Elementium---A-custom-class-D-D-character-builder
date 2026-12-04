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
