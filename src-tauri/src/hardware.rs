//! Hardware report for the portrait generator (ron-review-3 ticket 07): GPU adapters with dedicated VRAM (DXGI; WMI
//! AdapterRAM is capped at 4 GB so it is not used), system RAM, and a short CPU benchmark the app scales into an
//! "about N minutes" estimate. Detection never fails the command: missing pieces come back as empty / null.
use serde::Serialize;
use std::time::Instant;

#[derive(Serialize, Clone, Debug)]
#[serde(rename_all = "camelCase")]
pub struct GpuAdapter {
    pub name: String,
    /// Dedicated video memory in bytes (0 for software adapters and most integrated GPUs).
    pub dedicated_vram: u64,
    pub shared_memory: u64,
    /// Microsoft Basic Render Driver and similar (not a real GPU).
    pub software: bool,
}

#[derive(Serialize, Clone, Debug)]
#[serde(rename_all = "camelCase")]
pub struct HardwareReport {
    pub gpus: Vec<GpuAdapter>,
    /// Installed physical memory in bytes (null when unknown).
    pub total_ram: Option<u64>,
    pub available_ram: Option<u64>,
    pub cpu_threads: u32,
    /// Messages about parts that could not be read (shown nowhere critical; the app falls back safely).
    pub errors: Vec<String>,
}

#[cfg(windows)]
fn gpus() -> Result<Vec<GpuAdapter>, String> {
    use windows::Win32::Graphics::Dxgi::{CreateDXGIFactory1, IDXGIFactory1, DXGI_ADAPTER_FLAG_SOFTWARE};
    unsafe {
        let factory: IDXGIFactory1 = CreateDXGIFactory1().map_err(|e| e.to_string())?;
        let mut out = Vec::new();
        let mut i = 0;
        while let Ok(adapter) = factory.EnumAdapters1(i) {
            i += 1;
            let Ok(d) = adapter.GetDesc1() else { continue };
            let len = d.Description.iter().position(|c| *c == 0).unwrap_or(d.Description.len());
            out.push(GpuAdapter {
                name: String::from_utf16_lossy(&d.Description[..len]),
                dedicated_vram: d.DedicatedVideoMemory as u64,
                shared_memory: d.SharedSystemMemory as u64,
                software: (d.Flags & DXGI_ADAPTER_FLAG_SOFTWARE.0 as u32) != 0,
            });
        }
        Ok(out)
    }
}

#[cfg(not(windows))]
fn gpus() -> Result<Vec<GpuAdapter>, String> {
    Err("GPU detection is Windows only".into())
}

#[cfg(windows)]
fn ram() -> Result<(u64, u64), String> {
    use windows::Win32::System::SystemInformation::{GlobalMemoryStatusEx, MEMORYSTATUSEX};
    unsafe {
        let mut m = MEMORYSTATUSEX { dwLength: std::mem::size_of::<MEMORYSTATUSEX>() as u32, ..Default::default() };
        GlobalMemoryStatusEx(&mut m).map_err(|e| e.to_string())?;
        Ok((m.ullTotalPhys, m.ullAvailPhys))
    }
}

#[cfg(not(windows))]
fn ram() -> Result<(u64, u64), String> {
    Err("RAM detection is Windows only".into())
}

pub fn report() -> HardwareReport {
    let mut errors = Vec::new();
    let gpus = gpus().unwrap_or_else(|e| {
        errors.push(format!("gpu: {e}"));
        Vec::new()
    });
    let (total_ram, available_ram) = match ram() {
        Ok((t, a)) => (Some(t), Some(a)),
        Err(e) => {
            errors.push(format!("ram: {e}"));
            (None, None)
        }
    };
    let cpu_threads = std::thread::available_parallelism().map(|n| n.get() as u32).unwrap_or(1);
    HardwareReport { gpus, total_ram, available_ram, cpu_threads, errors }
}

/// Multiplies two n x n f32 matrices `reps` times (cache-friendly i-k-j loop); returns a checksum so it is not optimised away.
fn matmul_work(n: usize, reps: usize) -> f32 {
    let a: Vec<f32> = (0..n * n).map(|i| (i % 7) as f32 * 0.25).collect();
    let b: Vec<f32> = (0..n * n).map(|i| (i % 5) as f32 * 0.5).collect();
    let mut c = vec![0f32; n * n];
    for _ in 0..reps {
        for i in 0..n {
            for k in 0..n {
                let aik = a[i * n + k];
                let (crow, brow) = (&mut c[i * n..(i + 1) * n], &b[k * n..(k + 1) * n]);
                for j in 0..n {
                    crow[j] += aik * brow[j];
                }
            }
        }
    }
    c.iter().sum()
}

/// Short all-core f32 matrix-multiply test (about 0.3 s): returns GFLOPS summed over all threads. The app compares it with
/// the score of the dev laptop, where the helper's CPU time was measured, to scale the estimate (see src/core/imagegenTier.ts).
pub fn cpu_benchmark() -> f64 {
    const N: usize = 128;
    const REPS: usize = 60;
    let threads = std::thread::available_parallelism().map(|n| n.get()).unwrap_or(1);
    matmul_work(N, 2); // warm-up
    let start = Instant::now();
    let handles: Vec<_> = (0..threads).map(|_| std::thread::spawn(|| matmul_work(N, REPS))).collect();
    let mut sink = 0f32;
    for h in handles {
        sink += h.join().unwrap_or(0.0);
    }
    let secs = start.elapsed().as_secs_f64().max(1e-6);
    std::hint::black_box(sink);
    (threads * REPS) as f64 * 2.0 * (N * N * N) as f64 / secs / 1e9
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn report_never_panics_and_has_threads() {
        let r = report();
        assert!(r.cpu_threads >= 1);
        eprintln!("{r:?}");
    }

    #[test]
    fn benchmark_is_positive() {
        let s = cpu_benchmark();
        assert!(s > 0.0, "{s}");
        eprintln!("cpu benchmark GFLOPS: {s:.1}");
    }
}
