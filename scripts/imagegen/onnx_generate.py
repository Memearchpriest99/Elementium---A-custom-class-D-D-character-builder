"""Prompt -> PNG through the ONNX tiers (fp16 / int8 / int4) with ONNX Runtime (DirectML or CPU).
Usage: python onnx_generate.py "<prompt>" -o out.png --tier fp16 [--provider dml|cpu] [--seed 7] [--steps 20] [--cfg 8] [--size 512x640]
Tier folder: ELEMENTIUM_IMAGEGEN_HOME/onnx/<tier>/{text_encoder,unet,vae_decoder,tokenizer}/model.onnx
"""
import argparse, os, sys, time
from pathlib import Path
import numpy as np

HOME = Path(os.environ.get("ELEMENTIUM_IMAGEGEN_HOME", Path(__file__).resolve().parent.parent))
DEFAULT_NEG = "canvas frame, cartoon, 3d, photorealistic, text, watermark, signature, deformed, extra limbs, blurry"


def make_sessions(tier_dir, provider):
    import onnxruntime as ort
    prov = ["DmlExecutionProvider", "CPUExecutionProvider"] if provider == "dml" else ["CPUExecutionProvider"]
    so = ort.SessionOptions()
    if provider == "dml":
        so.enable_mem_pattern = False
        so.execution_mode = ort.ExecutionMode.ORT_SEQUENTIAL
    return {n: ort.InferenceSession(str(tier_dir / n / "model.onnx"), so, providers=prov)
            for n in ("text_encoder", "unet", "vae_decoder")}


def encode(tok, te, text):
    ids = tok(text, padding="max_length", max_length=77, truncation=True, return_tensors="np").input_ids.astype(np.int32)
    return te.run(None, {"input_ids": ids})[0]


def generate(tier_dir, sess, prompt, negative=DEFAULT_NEG, seed=1, steps=20, cfg=8.0, size=(512, 640)):
    import torch
    from transformers import CLIPTokenizer
    from diffusers import DPMSolverMultistepScheduler
    tok = CLIPTokenizer.from_pretrained(str(tier_dir / "tokenizer"))
    sch = DPMSolverMultistepScheduler.from_pretrained(str(tier_dir / "scheduler"), use_karras_sigmas=True)
    cond = encode(tok, sess["text_encoder"], prompt)
    unc = encode(tok, sess["text_encoder"], negative)
    dt = np.float16 if "float16" in sess["unet"].get_inputs()[0].type else np.float32
    ehs = np.concatenate([unc, cond]).astype(dt)
    gen = torch.Generator(device="cpu").manual_seed(seed)
    lat = torch.randn((1, 4, size[1] // 8, size[0] // 8), generator=gen) * sch.init_noise_sigma
    sch.set_timesteps(steps)
    unet = sess["unet"]
    for t in sch.timesteps:
        x = sch.scale_model_input(lat, t)
        x2 = np.concatenate([x.numpy()] * 2).astype(dt)
        eps = unet.run(None, {"sample": x2, "timestep": np.array([float(t)] * 2, dtype=dt), "ehs": ehs})[0].astype(np.float32)
        e = eps[0] + cfg * (eps[1] - eps[0])
        lat = sch.step(torch.from_numpy(e)[None], t, lat).prev_sample
    img = sess["vae_decoder"].run(None, {"latent": lat.numpy().astype(dt)})[0].astype(np.float32)
    img = np.clip((img[0].transpose(1, 2, 0) / 2 + 0.5), 0, 1)
    from PIL import Image
    return Image.fromarray((img * 255).round().astype(np.uint8))


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument("prompt"); ap.add_argument("-o", "--out", default="out.png")
    ap.add_argument("--tier", default="fp16"); ap.add_argument("--provider", default="dml")
    ap.add_argument("--negative", default=DEFAULT_NEG); ap.add_argument("--seed", type=int, default=1)
    ap.add_argument("--steps", type=int, default=20); ap.add_argument("--cfg", type=float, default=8.0)
    ap.add_argument("--size", default="512x640")
    a = ap.parse_args(argv)
    d = HOME / "onnx" / a.tier
    w, h = (int(v) for v in a.size.lower().split("x"))
    t0 = time.time(); sess = make_sessions(d, a.provider); t1 = time.time()
    img = generate(d, sess, a.prompt, a.negative, a.seed, a.steps, a.cfg, (w, h)); t2 = time.time()
    Path(a.out).parent.mkdir(parents=True, exist_ok=True); img.save(a.out)
    print(f"tier={a.tier} provider={a.provider} load={t1-t0:.1f}s generate={t2-t1:.1f}s steps={a.steps} -> {a.out}")


if __name__ == "__main__":
    main()
