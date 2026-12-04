"""Prompt -> PNG with Dungeons-and-Diffusion (D&Diffusion 3.0 Protogen) on the local GPU.

Usage:
  python generate.py "portrait of a tabaxi, face closeup" -o out.png [--seed 1] [--steps 25]
        [--cfg 8] [--size 512x640] [--negative "..."] [--cpu]
Run with the venv python in C:/Users/guych/Desktop/programming/elementium-image-gen/venv.
Override the model folder with the ELEMENTIUM_IMAGEGEN_HOME environment variable.
"""
import argparse, os, sys, time
from pathlib import Path

HOME = Path(
    os.environ.get("ELEMENTIUM_IMAGEGEN_HOME", "C:/Users/guych/Desktop/programming/elementium-image-gen")
)
CKPT = HOME / "model" / "D&Diffusion3.0_Protogen-fp32.safetensors"
CONFIG = HOME / "model" / "config"
DEFAULT_NEG = "canvas frame, cartoon, 3d, photorealistic, text, watermark, signature, deformed, extra limbs, blurry"


def parse_size(s):
    w, h = s.lower().split("x")
    return int(w), int(h)


def load_pipe(device):
    import torch
    from diffusers import StableDiffusionPipeline, DPMSolverMultistepScheduler

    dtype = torch.float16 if device == "cuda" else torch.float32
    pipe = StableDiffusionPipeline.from_single_file(
        str(CKPT), config=str(CONFIG), torch_dtype=dtype, safety_checker=None, local_files_only=True
    )
    pipe.scheduler = DPMSolverMultistepScheduler.from_config(pipe.scheduler.config, use_karras_sigmas=True)
    return pipe.to(device)


def generate(pipe, prompt, negative=DEFAULT_NEG, seed=1, steps=25, cfg=8.0, size=(512, 640)):
    import torch

    gen = torch.Generator(device="cpu").manual_seed(seed)
    return pipe(
        prompt, negative_prompt=negative, num_inference_steps=steps, guidance_scale=cfg,
        width=size[0], height=size[1], generator=gen, clip_skip=2,
    ).images[0]


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument("prompt")
    ap.add_argument("-o", "--out", default="out.png")
    ap.add_argument("--negative", default=DEFAULT_NEG)
    ap.add_argument("--seed", type=int, default=1)
    ap.add_argument("--steps", type=int, default=25)
    ap.add_argument("--cfg", type=float, default=8.0)
    ap.add_argument("--size", default="512x640")
    ap.add_argument("--cpu", action="store_true")
    a = ap.parse_args(argv)
    import torch

    device = "cpu" if a.cpu or not torch.cuda.is_available() else "cuda"
    t0 = time.time()
    pipe = load_pipe(device)
    t1 = time.time()
    img = generate(pipe, a.prompt, a.negative, a.seed, a.steps, a.cfg, parse_size(a.size))
    t2 = time.time()
    Path(a.out).parent.mkdir(parents=True, exist_ok=True)
    img.save(a.out)
    print(f"device={device} load={t1-t0:.1f}s generate={t2-t1:.1f}s ({a.steps} steps) -> {a.out}")


if __name__ == "__main__":
    main()
