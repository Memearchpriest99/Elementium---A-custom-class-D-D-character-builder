//! Gaussian noise identical to `torch.randn(shape, generator=torch.Generator("cpu").manual_seed(seed))` for float32 tensors whose
//! length is a multiple of 16 (torch fills uniforms from an mt19937 stream, then Box-Muller in blocks of 16). Same seed, same portrait
//! as the Python pipeline (scripts/imagegen/onnx_generate.py).

struct Mt19937 {
    state: [u32; 624],
    index: usize,
}

impl Mt19937 {
    fn new(seed: u32) -> Self {
        let mut state = [0u32; 624];
        state[0] = seed;
        for j in 1..624 {
            state[j] = 1812433253u32.wrapping_mul(state[j - 1] ^ (state[j - 1] >> 30)).wrapping_add(j as u32);
        }
        Mt19937 { state, index: 624 }
    }

    fn next_u32(&mut self) -> u32 {
        if self.index >= 624 {
            for k in 0..624 {
                let y = (self.state[k] & 0x8000_0000) | (self.state[(k + 1) % 624] & 0x7fff_ffff);
                let mut v = self.state[(k + 397) % 624] ^ (y >> 1);
                if y & 1 != 0 {
                    v ^= 0x9908_b0df;
                }
                self.state[k] = v;
            }
            self.index = 0;
        }
        let mut y = self.state[self.index];
        self.index += 1;
        y ^= y >> 11;
        y ^= (y << 7) & 0x9d2c_5680;
        y ^= (y << 15) & 0xefc6_0000;
        y ^ (y >> 18)
    }
}

/// `n` standard normal floats (n must be a multiple of 16, true for any latent of a size that is a multiple of 64).
pub fn randn(seed: u64, n: usize) -> Vec<f32> {
    assert!(n.is_multiple_of(16), "noise length must be a multiple of 16");
    let mut mt = Mt19937::new(seed as u32);
    let mut data: Vec<f32> = (0..n).map(|_| (mt.next_u32() & ((1 << 24) - 1)) as f32 * (1.0 / (1u32 << 24) as f32)).collect();
    for i in (0..n).step_by(16) {
        for j in 0..8 {
            let u1 = 1.0 - data[i + j];
            let u2 = data[i + j + 8];
            let radius = (-2.0f32 * u1.ln()).sqrt();
            let theta = 2.0f32 * std::f32::consts::PI * u2;
            data[i + j] = radius * theta.cos();
            data[i + j + 8] = radius * theta.sin();
        }
    }
    data
}
