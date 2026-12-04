import os, sys, tempfile, unittest
from pathlib import Path
import numpy as np
sys.path.insert(0, str(Path(__file__).resolve().parent))
from quant_logic import *


class T(unittest.TestCase):
    def test_roundtrip_error_bounded_by_half_step(self):
        w = np.random.default_rng(0).normal(size=(8, 16, 3, 3)).astype(np.float32)
        q, s = quantize_per_channel_int8(w)
        self.assertEqual(q.dtype, np.int8); self.assertEqual(s.shape, (8,))
        err = np.abs(dequantize_per_channel(q, s) - w).max(axis=(1, 2, 3))
        self.assertTrue((err <= s / 2 + 1e-6).all())

    def test_zero_channel(self):
        w = np.zeros((2, 4), np.float32); w[1] = [1, -2, 3, 0.5]
        q, s = quantize_per_channel_int8(w)
        self.assertEqual(s[0], 1.0); self.assertTrue((q[0] == 0).all()); self.assertEqual(abs(int(q[1][2])), 127)

    def test_axis(self):
        w = np.random.default_rng(1).normal(size=(4, 6)).astype(np.float32)
        q, s = quantize_per_channel_int8(w, axis=1)
        self.assertEqual(s.shape, (6,))

    def test_checksum_and_psnr(self):
        with tempfile.TemporaryDirectory() as d:
            p = Path(d) / "a" / "x.bin"; p.parent.mkdir(); p.write_bytes(b"abc")
            self.assertEqual(checksum_lines([p], d), ["ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad  a/x.bin"])
        a = np.zeros((4, 4)); self.assertEqual(psnr(a, a), float("inf")); self.assertLess(psnr(a, a + 10), 30)


if __name__ == "__main__":
    unittest.main()
