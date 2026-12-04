"""Copy the shipped tiers into release/<tier>/ and write SHA256SUMS.txt + manifest.json (sizes). python make_release.py fp16 int8 int4"""
import json, shutil, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from generate import HOME
from quant_logic import checksum_lines

REL = HOME / "release"
tiers = sys.argv[1:] or ["fp16", "int8", "int4"]
manifest = {}
for t in tiers:
    src, dst = HOME / "onnx" / t, REL / t
    if dst.exists():
        shutil.rmtree(dst)
    shutil.copytree(src, dst)
    files = [p for p in dst.rglob("*") if p.is_file()]
    (dst / "SHA256SUMS.txt").write_text("\n".join(checksum_lines(files, dst)) + "\n", encoding="utf-8")
    manifest[t] = {"files": len(files), "bytes": sum(p.stat().st_size for p in files),
                   "gib": round(sum(p.stat().st_size for p in files) / 2**30, 2)}
    print(t, manifest[t], flush=True)
(REL / "manifest.json").write_text(json.dumps(manifest, indent=1), encoding="utf-8")
sums = []
for t in tiers:
    sums += [f"{l.split('  ', 1)[0]}  {t}/{l.split('  ', 1)[1]}" for l in (REL / t / "SHA256SUMS.txt").read_text().splitlines()]
(REL / "SHA256SUMS.txt").write_text("\n".join(sums) + "\n", encoding="utf-8")
