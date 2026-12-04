"""Rewrite onnx/fp16/* models with a single external data file each (the exporter writes one file per weight)."""
import sys
from pathlib import Path
import onnx
sys.path.insert(0, str(Path(__file__).resolve().parent))
from generate import HOME
from onnx_quantize import save
for n in ("text_encoder", "unet", "vae_decoder"):
    p = HOME / "onnx" / "fp16" / n / "model.onnx"
    m = onnx.load(str(p)); save(m, p); print("consolidated", n, flush=True)
