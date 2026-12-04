//! Text to image on ONNX Runtime: CLIP text encoder, UNet with classifier-free guidance, DPM++ 2M Karras, VAE decoder.
//! Mirrors scripts/imagegen/onnx_generate.py (same tensor names: input_ids; sample, timestep, ehs; latent).
use crate::{rng, scheduler::DpmKarras, tokenizer::ClipTokenizer};
use half::f16;
use ort::ep;
use ort::session::Session;
use ort::value::{DynValue, Tensor, TensorElementType};
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicBool, Ordering};
use std::time::Instant;

pub const DEFAULT_NEGATIVE: &str = "canvas frame, cartoon, 3d, photorealistic, text, watermark, signature, deformed, extra limbs, blurry";

#[derive(Clone, Copy, PartialEq, Debug)]
pub enum Provider {
    Auto,
    Dml,
    Cpu,
}

pub struct Params {
    pub model_dir: PathBuf,
    pub prompt: String,
    pub negative: String,
    pub seed: u64,
    pub steps: Option<usize>,
    pub cfg: f32,
    pub size: Option<(usize, usize)>,
    pub provider: Provider,
    pub out: PathBuf,
    /// Raw little-endian f32 initial latents (tests and reference comparisons); otherwise noise from the seed.
    pub latents_file: Option<PathBuf>,
    pub warmup: bool,
}

/// What the helper reports; main.rs prints each as one JSON line.
pub enum Event {
    Status(String),
    Progress { stage: &'static str, step: usize, steps: usize },
    Done { path: PathBuf, provider: &'static str, steps: usize, width: usize, height: usize, seconds: f64 },
    Cancelled,
}

type R<T> = Result<T, String>;
fn err<E: std::fmt::Display>(what: &str) -> impl FnOnce(E) -> String + '_ {
    move |e| format!("{what}: {e}")
}

struct Models {
    te: Session,
    unet: Session,
    vae: Session,
    fp16: bool,
}

fn open(path: &Path, dml: bool) -> R<Session> {
    let b = Session::builder().map_err(err("session builder"))?;
    let mut b = if dml {
        let b = b.with_execution_providers([ep::DirectML::default().build().error_on_failure()]).map_err(err("DirectML provider"))?;
        // DirectML needs sequential execution and no memory pattern
        b.with_memory_pattern(false).map_err(err("session options"))?.with_parallel_execution(false).map_err(err("session options"))?
    } else {
        b.with_execution_providers([ep::CPU::default().build()]).map_err(err("CPU provider"))?
    };
    b.commit_from_file(path).map_err(|e| format!("cannot load {}: {e}", path.display()))
}

fn load(dir: &Path, dml: bool) -> R<Models> {
    let m = |n: &str| -> R<Session> {
        let p = dir.join(n).join("model.onnx");
        if !p.is_file() {
            return Err(format!("model file missing: {}", p.display()));
        }
        open(&p, dml)
    };
    let unet = m("unet")?;
    let fp16 = unet.inputs().first().map(|i| i.dtype().tensor_type() == Some(TensorElementType::Float16)).unwrap_or(true);
    Ok(Models { te: m("text_encoder")?, unet, vae: m("vae_decoder")?, fp16 })
}

fn to_f32(v: &DynValue) -> R<Vec<f32>> {
    if let Ok((_, d)) = v.try_extract_tensor::<f32>() {
        return Ok(d.to_vec());
    }
    let (_, d) = v.try_extract_tensor::<f16>().map_err(err("unexpected output type"))?;
    Ok(d.iter().map(|x| x.to_f32()).collect())
}

fn tensor<const N: usize>(shape: [usize; N], data: &[f32], fp16: bool) -> R<DynValue> {
    let t = if fp16 {
        Tensor::from_array((shape, data.iter().map(|&x| f16::from_f32(x)).collect::<Vec<_>>())).map(|t| t.into_dyn())
    } else {
        Tensor::from_array((shape, data.to_vec())).map(|t| t.into_dyn())
    };
    t.map_err(err("tensor"))
}

fn encode(models: &mut Models, tok: &ClipTokenizer, text: &str) -> R<Vec<f32>> {
    let ids = tok.encode(text);
    let input = Tensor::from_array(([1usize, ids.len()], ids)).map_err(err("tensor"))?;
    let out = models.te.run(ort::inputs!["input_ids" => input]).map_err(err("text encoder"))?;
    to_f32(&out[0])
}

fn noise(p: &Params, w: usize, h: usize) -> R<Vec<f32>> {
    let n = 4 * (h / 8) * (w / 8);
    match &p.latents_file {
        Some(f) => {
            let bytes = std::fs::read(f).map_err(err("latents file"))?;
            let v: Vec<f32> = bytes.chunks_exact(4).map(|c| f32::from_le_bytes([c[0], c[1], c[2], c[3]])).collect();
            if v.len() != n {
                return Err(format!("latents file has {} values, {} expected", v.len(), n));
            }
            Ok(v)
        }
        None => Ok(rng::randn(p.seed, n)),
    }
}

/// Denoise to a latent. Returns None when cancelled.
#[allow(clippy::too_many_arguments)]
fn denoise(
    models: &mut Models,
    ehs: &[f32],
    mut lat: Vec<f32>,
    (w, h): (usize, usize),
    steps: usize,
    cfg: f32,
    stage: &'static str,
    cancel: &AtomicBool,
    report: &mut dyn FnMut(Event),
) -> R<Option<Vec<f32>>> {
    let mut sched = DpmKarras::new(steps);
    let ehs_t = |m: &Models| tensor([2, 77, ehs.len() / 154], ehs, m.fp16);
    let (lh, lw) = (h / 8, w / 8);
    let n = lat.len();
    report(Event::Progress { stage, step: 0, steps });
    for i in 0..steps {
        if cancel.load(Ordering::Relaxed) {
            return Ok(None);
        }
        let t = sched.timesteps[i] as f32;
        let x2: Vec<f32> = lat.iter().chain(lat.iter()).copied().collect();
        let ts = if models.fp16 {
            Tensor::from_array(([2usize], vec![f16::from_f32(t); 2])).map(|t| t.into_dyn())
        } else {
            Tensor::from_array(([2usize], vec![t; 2])).map(|t| t.into_dyn())
        }
        .map_err(err("tensor"))?;
        let out = models
            .unet
            .run(ort::inputs!["sample" => tensor([2, 4, lh, lw], &x2, models.fp16)?, "timestep" => ts, "ehs" => ehs_t(models)?])
            .map_err(err("unet"))?;
        let eps = to_f32(&out[0])?;
        let guided: Vec<f32> = (0..n).map(|k| eps[k] + cfg * (eps[n + k] - eps[k])).collect();
        lat = sched.step(&guided, &lat);
        report(Event::Progress { stage, step: i + 1, steps });
    }
    Ok(Some(lat))
}

fn write_png(path: &Path, rgb: &[u8], w: usize, h: usize) -> R<()> {
    if let Some(dir) = path.parent() {
        std::fs::create_dir_all(dir).map_err(err("output folder"))?;
    }
    let file = std::fs::File::create(path).map_err(err("output file"))?;
    let mut enc = png::Encoder::new(std::io::BufWriter::new(file), w as u32, h as u32);
    enc.set_color(png::ColorType::Rgb);
    enc.set_depth(png::BitDepth::Eight);
    enc.write_header().map_err(err("png"))?.write_image_data(rgb).map_err(err("png"))
}

pub fn generate(p: &Params, cancel: &AtomicBool, report: &mut dyn FnMut(Event)) -> R<()> {
    let start = Instant::now();
    let tokdir = p.model_dir.join("tokenizer");
    let read = |f: &str| std::fs::read_to_string(tokdir.join(f)).map_err(|e| format!("tokenizer file {f}: {e}"));
    let tok = ClipTokenizer::new(&read("vocab.json")?, &read("merges.txt")?)?;

    report(Event::Progress { stage: "loading", step: 0, steps: 0 });
    let (mut models, used) = match p.provider {
        Provider::Cpu => (load(&p.model_dir, false)?, "cpu"),
        Provider::Dml => (load(&p.model_dir, true)?, "dml"),
        Provider::Auto => match load(&p.model_dir, true) {
            Ok(m) => (m, "dml"),
            Err(e) => {
                report(Event::Status(format!("DirectML unavailable ({e}); using the CPU")));
                (load(&p.model_dir, false)?, "cpu")
            }
        },
    };
    // GPU: 512x640, 20 steps. CPU: 384x512, 10 steps (about 13 s per step at 512x640 is too slow).
    let (w, h) = p.size.unwrap_or(if used == "dml" { (512, 640) } else { (384, 512) });
    let steps = p.steps.unwrap_or(if used == "dml" { 20 } else { 10 });
    if w % 64 != 0 || h % 64 != 0 || w == 0 || h == 0 {
        return Err(format!("size {w}x{h} must be a multiple of 64"));
    }

    report(Event::Progress { stage: "encoding", step: 0, steps: 0 });
    let cond = encode(&mut models, &tok, &p.prompt)?;
    let unc = encode(&mut models, &tok, &p.negative)?;
    let ehs: Vec<f32> = unc.iter().chain(cond.iter()).copied().collect();

    // the first DirectML image compiles its kernels (about 15 s): do it on a throw-away 2-step render
    if used == "dml" && p.warmup {
        let lat = rng::randn(0, 4 * (h / 8) * (w / 8));
        if denoise(&mut models, &ehs, lat, (w, h), 2, p.cfg, "warmup", cancel, report)?.is_none() {
            report(Event::Cancelled);
            return Ok(());
        }
    }

    let lat = noise(p, w, h)?;
    let Some(lat) = denoise(&mut models, &ehs, lat, (w, h), steps, p.cfg, "denoising", cancel, report)? else {
        report(Event::Cancelled);
        return Ok(());
    };

    report(Event::Progress { stage: "decoding", step: 0, steps: 0 });
    let out = models.vae.run(ort::inputs!["latent" => tensor([1, 4, h / 8, w / 8], &lat, models.fp16)?]).map_err(err("vae"))?;
    let img = to_f32(&out[0])?;
    let plane = w * h;
    let mut rgb = vec![0u8; plane * 3];
    for i in 0..plane {
        for c in 0..3 {
            rgb[i * 3 + c] = ((img[c * plane + i] / 2.0 + 0.5).clamp(0.0, 1.0) * 255.0).round() as u8;
        }
    }
    write_png(&p.out, &rgb, w, h)?;
    report(Event::Done { path: p.out.clone(), provider: used, steps, width: w, height: h, seconds: start.elapsed().as_secs_f64() });
    Ok(())
}
