"""Export D&Diffusion (SD 1.x) to ONNX fp16: text_encoder, unet, vae_decoder -> onnx/fp16/.
Run with the venv python. The text encoder wrapper bakes in clip skip 2 (diffusers clip_skip=2 = hidden_states[-3] + final layer norm, same as generate.py).
"""
import os, sys, shutil
from pathlib import Path
import torch

sys.path.insert(0, str(Path(__file__).resolve().parent))
from generate import CKPT, CONFIG, HOME
from diffusers import StableDiffusionPipeline

DT = os.environ.get("ELEMENTIUM_ONNX_DTYPE", "fp16")  # fp16 (the shipped GPU tier) or fp32 (source of the CPU-friendly quantised tiers)
TD = torch.float16 if DT == "fp16" else torch.float32
OUT = Path(os.environ.get("ELEMENTIUM_ONNX_OUT", HOME / "onnx" / DT))


class TextEnc(torch.nn.Module):
    def __init__(self, te):
        super().__init__(); self.te = te
    def forward(self, ids):
        h = self.te(ids, output_hidden_states=True).hidden_states[-3]
        return self.te.text_model.final_layer_norm(h)


class UNet(torch.nn.Module):
    def __init__(self, u):
        super().__init__(); self.u = u
    def forward(self, sample, timestep, encoder_hidden_states):
        return self.u(sample, timestep, encoder_hidden_states, return_dict=False)[0]


class VaeDec(torch.nn.Module):
    def __init__(self, v):
        super().__init__(); self.v = v
    def forward(self, latent):
        return self.v.decode(latent / self.v.config.scaling_factor, return_dict=False)[0]


def export(m, args, path, names, outs, dyn):
    path.parent.mkdir(parents=True, exist_ok=True)
    with torch.no_grad():
        torch.onnx.export(m, args, str(path), input_names=names, output_names=outs, dynamic_axes=dyn,
                          opset_version=17, dynamo=False)
    print("exported", path, flush=True)


def main(only=None):
    pipe = StableDiffusionPipeline.from_single_file(str(CKPT), config=str(CONFIG), torch_dtype=TD,
                                                    safety_checker=None, local_files_only=True).to("cuda")
    ids = torch.zeros(1, 77, dtype=torch.int32, device="cuda")
    if only in (None, "text"):
        export(TextEnc(pipe.text_encoder).eval(), (ids,), OUT / "text_encoder" / "model.onnx", ["input_ids"], ["hidden"],
               {"input_ids": {0: "b"}, "hidden": {0: "b"}})
    if only == "text":
        return
    s = torch.randn(2, 4, 80, 64, dtype=TD, device="cuda")
    t = torch.tensor([500, 500], dtype=TD, device="cuda")
    e = torch.randn(2, 77, 768, dtype=TD, device="cuda")
    export(UNet(pipe.unet).eval(), (s, t, e), OUT / "unet" / "model.onnx", ["sample", "timestep", "ehs"], ["out"],
           {"sample": {0: "b", 2: "h", 3: "w"}, "timestep": {0: "b"}, "ehs": {0: "b"}, "out": {0: "b", 2: "h", 3: "w"}})
    export(VaeDec(pipe.vae).eval(), (s[:1],), OUT / "vae_decoder" / "model.onnx", ["latent"], ["image"],
           {"latent": {0: "b", 2: "h", 3: "w"}, "image": {0: "b", 2: "h2", 3: "w2"}})
    for d in ("tokenizer", "scheduler"):
        if (CONFIG / d).exists():
            shutil.copytree(CONFIG / d, OUT / d, dirs_exist_ok=True)


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else None)
