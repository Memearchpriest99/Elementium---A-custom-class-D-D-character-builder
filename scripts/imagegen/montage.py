"""python montage.py <dir> <name> <seed> <tiers...> -> <dir>/montage_<name>_s<seed>.png (tiers side by side, 50% scale ok)"""
import sys
from pathlib import Path
from PIL import Image
d, name, seed, tiers = Path(sys.argv[1]), sys.argv[2], sys.argv[3], sys.argv[4:]
ims = [Image.open(d / f"{t}_{name}_s{seed}.png") for t in tiers]
W = sum(i.width for i in ims); m = Image.new("RGB", (W, ims[0].height))
x = 0
for i in ims:
    m.paste(i, (x, 0)); x += i.width
m.save(d / f"montage_{name}_s{seed}.png")
