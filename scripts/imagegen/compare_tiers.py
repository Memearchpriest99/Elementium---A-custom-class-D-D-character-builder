"""Render the same seeds in every tier: python compare_tiers.py <provider> <steps> [tiers...]  -> out/cmp/<provider>/<tier>_<name>_s<seed>.png + timings.json"""
import json, sys, time
from pathlib import Path
import numpy as np
sys.path.insert(0, str(Path(__file__).resolve().parent))
from onnx_generate import HOME, make_sessions, generate
from quant_logic import psnr

PROMPTS = {
    "elf": "close-up face portrait of an elf, D&D, fantasy, detailed face and eyes, pointed ears, colored digital painting, realistic, sharp focus, art by Greg Rutkowski",
    "tabaxi": "portrait (painting) of tabaxi, closeup, D&D, fantasy, intricate, elegant, highly detailed, artstation, concept art, sharp focus, (brush strokes)",
    "dwarf": "portrait of a dwarf cleric, face closeup, D&D, fantasy, braided beard, detailed face, colored digital painting, sharp focus",
}
SEEDS = [7, 21]
provider, steps = sys.argv[1], int(sys.argv[2])
tiers = sys.argv[3:] or ["fp16", "int8", "int4"]
out = HOME / "out" / "cmp" / f"{provider}{steps}"
out.mkdir(parents=True, exist_ok=True)
res = {}
for tier in tiers:
    d = HOME / "onnx" / tier
    t0 = time.time(); sess = make_sessions(d, provider); load = time.time() - t0
    generate(d, sess, "warm up", steps=2, size=(512, 640))  # compile / first-run cost excluded
    times = []
    for name, p in PROMPTS.items():
        for s in SEEDS:
            t0 = time.time(); img = generate(d, sess, p, seed=s, steps=steps); times.append(time.time() - t0)
            img.save(out / f"{tier}_{name}_s{s}.png")
    res[tier] = {"load_s": round(load, 1), "mean_gen_s": round(float(np.mean(times)), 2), "times": [round(t, 1) for t in times]}
    print(tier, res[tier], flush=True)
from PIL import Image
for tier in tiers:
    if tier == "fp16" or "fp16" not in tiers: continue
    ps = [psnr(np.array(Image.open(out / f"fp16_{n}_s{s}.png")), np.array(Image.open(out / f"{tier}_{n}_s{s}.png"))) for n in PROMPTS for s in SEEDS]
    res[tier]["psnr_vs_fp16"] = [round(v, 1) for v in ps]
(out / "timings.json").write_text(json.dumps(res, indent=1))
print(json.dumps(res))
