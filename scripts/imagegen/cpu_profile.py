"""CPU timing of one UNet step / the VAE for tier + latent size + thread count: python cpu_profile.py <tier> <threads> [batch]"""
import sys, time
import numpy as np, onnxruntime as ort
sys.path.insert(0, __import__('pathlib').Path(__file__).resolve().parent.__str__())
from onnx_generate import HOME
tier, th = sys.argv[1], int(sys.argv[2]); b = int(sys.argv[3]) if len(sys.argv) > 3 else 2
d = HOME / "onnx" / tier
so = ort.SessionOptions(); so.intra_op_num_threads = th
u = ort.InferenceSession(str(d / "unet" / "model.onnx"), so, providers=["CPUExecutionProvider"])
v = ort.InferenceSession(str(d / "vae_decoder" / "model.onnx"), so, providers=["CPUExecutionProvider"])
dt = np.float16 if "float16" in u.get_inputs()[0].type else np.float32
for h, w in ((80, 64), (72, 56), (64, 48)):
    x = np.random.randn(b, 4, h, w).astype(dt); e = np.random.randn(b, 77, 768).astype(dt); t = np.array([500.] * b, dtype=dt)
    u.run(None, {"sample": x, "timestep": t, "ehs": e})
    t0 = time.time(); u.run(None, {"sample": x, "timestep": t, "ehs": e}); a = time.time() - t0
    t0 = time.time(); v.run(None, {"latent": x[:1]}); c = time.time() - t0
    print(f"{tier} threads={th} batch={b} latent={h}x{w}: unet_step={a:.1f}s vae={c:.1f}s", flush=True)
