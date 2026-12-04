"""Batch race portraits from scripts/imagegen/race-prompts.json (model loaded once).

Usage (venv python of elementium-image-gen, see NOTES.md):
  make-race-images.py gen [--seeds 7,8,9] [--out DIR] [key ...]   write DIR/<key>_s<seed>.png for the given seeds (default: the entry's seed)
  make-race-images.py build [--out DIR] [key ...]                  convert DIR/<key>_s<accepted seed>.png to src/assets/races/<key>.jpg (512 px wide)
Then add the manifest entry in src/data/raceImages.json (file only, no source) for each key.
"""
import argparse, json, sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent.parent
sys.path.insert(0, str(HERE))
PROMPTS = json.loads((HERE / "race-prompts.json").read_text(encoding="utf8"))
DEFAULT_OUT = Path("C:/Users/guych/Desktop/programming/elementium-image-gen/out/races")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("mode", choices=["gen", "build"])
    ap.add_argument("keys", nargs="*")
    ap.add_argument("--seeds")
    ap.add_argument("--out", default=str(DEFAULT_OUT))
    a = ap.parse_args()
    out = Path(a.out)
    out.mkdir(parents=True, exist_ok=True)
    entries = [e for e in PROMPTS["races"] if not a.keys or e["key"] in a.keys]
    w, h = (int(v) for v in PROMPTS["size"].split("x"))
    if a.mode == "gen":
        import generate as g
        import torch
        pipe = g.load_pipe("cuda" if torch.cuda.is_available() else "cpu")
        for e in entries:
            seeds = [int(s) for s in a.seeds.split(",")] if a.seeds else [e["seed"]]
            for s in seeds:
                img = g.generate(pipe, e["prompt"], e["negative"], s, PROMPTS["steps"], PROMPTS["cfg"], (w, h))
                img.save(out / f"{e['key']}_s{s}.png")
                print(e["key"], s, flush=True)
    else:
        from PIL import Image
        dest = ROOT / "src" / "assets" / "races"
        dest.mkdir(parents=True, exist_ok=True)
        for e in entries:
            img = Image.open(out / f"{e['key']}_s{e['seed']}.png").convert("RGB")
            img = img.resize((512, round(img.height * 512 / img.width)), Image.LANCZOS)
            img.save(dest / f"{e['key']}.jpg", "JPEG", quality=82, optimize=True)
            print(e["key"], "->", dest / f"{e['key']}.jpg")


if __name__ == "__main__":
    main()
