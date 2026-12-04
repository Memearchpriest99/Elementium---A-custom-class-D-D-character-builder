"""Builds the bundled race portraits in src/assets/races/ from their sources.

Usage: python scripts/build-race-images.py [key ...]   (no key = every manifest entry that has a source)

Reads src/data/raceImages.json. Each image entry may carry:
  "source": path of the original picture (relative to the repo root, e.g. "assets/gith.jpeg"),
  "crop":   [x, y, width, height] in source pixels, the face-focused region (3:4 portrait is what the cards show).
The crop is resized to 512 px wide and saved as JPEG (the "file" of the entry). To add a portrait: put the picture
anywhere, add an entry { "file": "<key>.jpg", "source": "...", "crop": [...] } and map race names to the key in "races".
Needs Pillow (pip install pillow).
"""
import json
import sys
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
MANIFEST = ROOT / "src" / "data" / "raceImages.json"
OUT = ROOT / "src" / "assets" / "races"
WIDTH = 512


def build(key: str, entry: dict) -> None:
    img = Image.open(ROOT / entry["source"]).convert("RGB")
    x, y, w, h = entry.get("crop") or [0, 0, *img.size]
    img = img.crop((x, y, x + w, y + h))
    img = img.resize((WIDTH, round(h * WIDTH / w)), Image.LANCZOS)
    OUT.mkdir(parents=True, exist_ok=True)
    img.save(OUT / entry["file"], "JPEG", quality=82, optimize=True)
    print(f"{key}: {entry['file']} {img.size}")


def main() -> None:
    images = json.loads(MANIFEST.read_text(encoding="utf8"))["images"]
    keys = sys.argv[1:] or [k for k, e in images.items() if "source" in e]
    for key in keys:
        build(key, images[key])


if __name__ == "__main__":
    main()
