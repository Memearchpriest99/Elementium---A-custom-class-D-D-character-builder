"""Make the quantised tiers from onnx/fp16:  python onnx_quantize.py int8|int4
 - MatMul weights -> MatMulNBits (8 or 4 bit, RTN, block 32) via onnxruntime.quantization.
 - Conv weights  -> int8 per-output-channel + DequantizeLinear + Cast(fp16) (weight-only; compute stays fp16).
 - VAE decoder stays fp16 (quality). Everything is saved with ONE external data file per model.
"""
import shutil, sys
from pathlib import Path
import numpy as np
import onnx
from onnx import numpy_helper, helper, TensorProto

sys.path.insert(0, str(Path(__file__).resolve().parent))
from generate import HOME
from quant_logic import quantize_per_channel_int8

import os
SRC = HOME / "onnx" / os.environ.get("ELEMENTIUM_QUANT_SRC", "fp16")  # fp32 source = fp32 activations (fast on CPU)


def save(model, path):
    path.parent.mkdir(parents=True, exist_ok=True)
    for f in path.parent.glob("*"):
        f.unlink()
    onnx.save_model(model, str(path), save_as_external_data=True, all_tensors_to_one_file=True,
                    location="model.onnx.data", size_threshold=1024)


def conv_int8(model, fp16=True):
    inits = {i.name: i for i in model.graph.initializer}
    new_nodes, drop = [], set()
    for n in model.graph.node:
        if n.op_type == "Conv" and n.input[1] in inits and n.input[1] not in drop:
            w = numpy_helper.to_array(inits[n.input[1]])
            if w.size < 4096:
                new_nodes.append(n); continue
            q, s = quantize_per_channel_int8(w, axis=0)
            base = n.input[1]
            model.graph.initializer.extend([numpy_helper.from_array(q, base + "_q"), numpy_helper.from_array(s, base + "_s")])
            drop.add(base)
            new_nodes.append(helper.make_node("DequantizeLinear", [base + "_q", base + "_s"], [base + "_f32"], axis=0, name=base + "_dq"))
            if fp16:
                new_nodes.append(helper.make_node("Cast", [base + "_f32"], [base + "_f16"], to=TensorProto.FLOAT16, name=base + "_cast"))
                n.input[1] = base + "_f16"
            else:
                n.input[1] = base + "_f32"
        new_nodes.append(n)
    keep = [i for i in model.graph.initializer if i.name not in drop]
    del model.graph.initializer[:]
    model.graph.initializer.extend(keep)
    del model.graph.node[:]
    model.graph.node.extend(new_nodes)
    return model


def matmul_nbits(path, bits):
    from onnxruntime.quantization.matmul_nbits_quantizer import MatMulNBitsQuantizer
    q = MatMulNBitsQuantizer(str(path), bits=bits, block_size=32, is_symmetric=True)
    q.process()
    return q.model.model


def main(tier):
    suffix = "" if SRC.name == "fp16" else "-" + SRC.name
    bits = {"int8": 8, "int4": 4}[tier]
    dst = HOME / "onnx" / (tier + suffix)
    for d in ("tokenizer", "scheduler"):
        shutil.copytree(SRC / d, dst / d, dirs_exist_ok=True)
    (dst / "vae_decoder").mkdir(parents=True, exist_ok=True)
    save(onnx.load(str(SRC / "vae_decoder" / "model.onnx")), dst / "vae_decoder" / "model.onnx")
    for name in ("text_encoder", "unet"):
        # the text encoder stays 8-bit in both tiers: at 4-bit the prompt is followed much less (the dwarf lost her beard)
        m = matmul_nbits(SRC / name / "model.onnx", 8 if name == "text_encoder" else bits)
        if name == "unet":
            m = conv_int8(m, fp16=SRC.name == "fp16")
        save(m, dst / name / "model.onnx")
        print("done", tier, name, flush=True)


if __name__ == "__main__":
    main(sys.argv[1])
