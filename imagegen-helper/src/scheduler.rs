//! DPM-Solver++ (2M, midpoint) with Karras sigmas: a port of diffusers' DPMSolverMultistepScheduler as the reference pipeline builds it
//! (scaled_linear betas 0.00085..0.012, 1000 train steps, epsilon prediction, final sigma zero, lower order at the end).

pub struct DpmKarras {
    pub timesteps: Vec<i64>,
    /// `steps + 1` values, the last one is 0.
    pub sigmas: Vec<f64>,
    prev_x0: Option<Vec<f32>>,
    step_index: usize,
    lower_order_nums: usize,
}

fn alpha_sigma(sigma: f64) -> (f64, f64) {
    let a = 1.0 / (sigma * sigma + 1.0).sqrt();
    (a, sigma * a)
}

fn lambda(sigma: f64) -> f64 {
    let (a, s) = alpha_sigma(sigma);
    a.ln() - s.ln()
}

impl DpmKarras {
    pub fn new(steps: usize) -> Self {
        const TRAIN: usize = 1000;
        // float32 like the torch reference, so the rounded timesteps agree
        let (b0, b1) = (0.00085f32.sqrt(), 0.012f32.sqrt());
        let mut cum = 1.0f32;
        let mut base: Vec<f64> = Vec::with_capacity(TRAIN);
        for i in 0..TRAIN {
            let b = (b0 + (b1 - b0) * (i as f32 / (TRAIN - 1) as f32)).powi(2);
            cum *= 1.0 - b;
            base.push((((1.0 - cum) / cum) as f32).sqrt() as f64);
        }
        let log_sigmas: Vec<f64> = base.iter().map(|s| s.ln()).collect();
        let (sigma_max, sigma_min) = (base[TRAIN - 1], base[0]);
        let rho = 7.0f64;
        let (min_inv, max_inv) = (sigma_min.powf(1.0 / rho), sigma_max.powf(1.0 / rho));
        let mut sigmas: Vec<f64> = (0..steps)
            .map(|i| {
                let ramp = if steps > 1 { i as f64 / (steps - 1) as f64 } else { 0.0 };
                (max_inv + ramp * (min_inv - max_inv)).powf(rho)
            })
            .collect();
        let timesteps = sigmas.iter().map(|&s| sigma_to_t(s, &log_sigmas).round() as i64).collect();
        sigmas.push(0.0);
        DpmKarras { timesteps, sigmas, prev_x0: None, step_index: 0, lower_order_nums: 0 }
    }

    /// One denoising step: the noise prediction `eps` for `sample` gives the next sample.
    pub fn step(&mut self, eps: &[f32], sample: &[f32]) -> Vec<f32> {
        let i = self.step_index;
        let n = self.timesteps.len();
        let (alpha_s, sigma_s) = alpha_sigma(self.sigmas[i]);
        let x0: Vec<f32> = sample.iter().zip(eps).map(|(&x, &e)| ((x as f64 - sigma_s * e as f64) / alpha_s) as f32).collect();
        // the final step is first order (final sigma zero)
        let lower_final = i == n - 1;
        let first_order = self.lower_order_nums < 1 || lower_final || self.prev_x0.is_none();
        let (sig_t, sig_s0) = (self.sigmas[i + 1], self.sigmas[i]);
        let (alpha_t, sigma_t) = alpha_sigma(sig_t);
        let h = lambda(sig_t) - lambda(sig_s0);
        let ratio = sigma_t / sigma_s;
        let phi = alpha_t * ((-h).exp() - 1.0);
        let out: Vec<f32> = if first_order {
            sample.iter().zip(&x0).map(|(&x, &m)| (ratio * x as f64 - phi * m as f64) as f32).collect()
        } else {
            let prev = self.prev_x0.as_ref().unwrap();
            let h0 = lambda(sig_s0) - lambda(self.sigmas[i - 1]);
            let r0 = h0 / h;
            sample
                .iter()
                .zip(x0.iter().zip(prev))
                .map(|(&x, (&m0, &m1))| {
                    let d1 = (m0 as f64 - m1 as f64) / r0;
                    (ratio * x as f64 - phi * m0 as f64 - 0.5 * phi * d1) as f32
                })
                .collect()
        };
        self.prev_x0 = Some(x0);
        if self.lower_order_nums < 2 {
            self.lower_order_nums += 1;
        }
        self.step_index += 1;
        out
    }
}

fn sigma_to_t(sigma: f64, log_sigmas: &[f64]) -> f64 {
    let log_sigma = sigma.max(1e-10).ln();
    let low = log_sigmas.iter().filter(|&&l| log_sigma - l >= 0.0).count().saturating_sub(1).min(log_sigmas.len() - 2);
    let high = low + 1;
    let w = ((log_sigmas[low] - log_sigma) / (log_sigmas[low] - log_sigmas[high])).clamp(0.0, 1.0);
    (1.0 - w) * low as f64 + w * high as f64
}
