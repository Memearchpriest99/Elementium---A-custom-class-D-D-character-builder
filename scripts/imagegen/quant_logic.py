"""Pure helpers for the quantised tiers (no ONNX or torch needed, so they are unit-tested)."""
import hashlib
import numpy as np


def quantize_per_channel_int8(w, axis=0):
    """Symmetric per-channel int8: returns (q int8, scale float32 per channel). Zero channels get scale 1."""
    w = np.asarray(w, dtype=np.float32)
    red = tuple(i for i in range(w.ndim) if i != axis)
    amax = np.abs(w).max(axis=red)
    scale = np.where(amax == 0, 1.0, amax / 127.0).astype(np.float32)
    shape = [1] * w.ndim
    shape[axis] = -1
    q = np.clip(np.round(w / scale.reshape(shape)), -127, 127).astype(np.int8)
    return q, scale


def dequantize_per_channel(q, scale, axis=0):
    shape = [1] * q.ndim
    shape[axis] = -1
    return q.astype(np.float32) * scale.reshape(shape)


def sha256_file(path, chunk=1 << 20):
    h = hashlib.sha256()
    with open(path, "rb") as f:
        while b := f.read(chunk):
            h.update(b)
    return h.hexdigest()


def checksum_lines(files, base):
    """'<sha256>  <relative path>' lines (sha256sum format), sorted by path."""
    from pathlib import Path
    base = Path(base)
    return [f"{sha256_file(p)}  {Path(p).relative_to(base).as_posix()}" for p in sorted(files)]


def psnr(a, b):
    a = np.asarray(a, dtype=np.float64); b = np.asarray(b, dtype=np.float64)
    mse = ((a - b) ** 2).mean()
    return float("inf") if mse == 0 else float(10 * np.log10(255.0 ** 2 / mse))
