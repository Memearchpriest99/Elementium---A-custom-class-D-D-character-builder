"""Smoke test: python test_generate.py  (needs the model; ~30 s on the RTX 5060)."""
import sys, tempfile
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
import generate

assert generate.parse_size("512x640") == (512, 640)
out = Path(tempfile.mkdtemp()) / "smoke.png"
generate.main(["portrait of a tabaxi, face closeup", "-o", str(out), "--steps", "8", "--size", "384x384"])
assert out.stat().st_size > 10_000
print("OK")
