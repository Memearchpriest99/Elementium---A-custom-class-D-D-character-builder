//! elementium-imagegen: generates one portrait PNG and reports JSON lines on stdout.
//!
//! `elementium-imagegen --model-dir <tier folder> --prompt "..." --out portrait.png [--negative ".."] [--seed 7] [--steps N] [--cfg 8]
//! [--size 512x640] [--provider auto|dml|cpu] [--no-warmup] [--latents f32.bin] [--ort-dll path] [--exit-on-stdin-close]`
//!
//! stdout, one JSON object per line: {"type":"status","message":..}, {"type":"progress","stage":"loading|encoding|warmup|denoising|decoding",
//! "step":n,"steps":m}, {"type":"done","path":..,"provider":"dml|cpu","steps":..,"width":..,"height":..,"seconds":..}, {"type":"cancelled"},
//! {"type":"error","message":..}. Cancel: write a line `cancel` to stdin (or kill the process).
use elementium_imagegen::pipeline::{generate, Event, Params, Provider, DEFAULT_NEGATIVE};
use serde_json::json;
use std::io::{BufRead, Write};
use std::path::PathBuf;
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::Arc;

fn emit(v: serde_json::Value) {
    let mut o = std::io::stdout().lock();
    let _ = writeln!(o, "{v}");
    let _ = o.flush();
}

/// Splits `--name=value` into its name and value (the form the app uses, so a value that starts with `--` is never taken for a flag).
/// Only long flags are split; a bare `--name value` pair still works.
fn split_flag(arg: &str) -> (&str, Option<&str>) {
    match arg.strip_prefix("--").and_then(|rest| rest.find('=')) {
        Some(i) => (&arg[..i + 2], Some(&arg[i + 3..])),
        None => (arg, None),
    }
}

fn parse(args: &[String]) -> Result<(Params, Option<PathBuf>, bool), String> {
    let mut p = Params {
        model_dir: PathBuf::new(),
        prompt: String::new(),
        negative: DEFAULT_NEGATIVE.to_string(),
        seed: 1,
        steps: None,
        cfg: 8.0,
        size: None,
        provider: Provider::Auto,
        out: PathBuf::from("portrait.png"),
        latents_file: None,
        warmup: true,
    };
    let (mut dll, mut exit_on_close) = (None, false);
    let mut it = args.iter();
    while let Some(raw) = it.next() {
        let (a, attached) = split_flag(raw);
        let mut val = || attached.map(str::to_string).or_else(|| it.next().cloned()).ok_or(format!("{a} needs a value"));
        match a {
            "--model-dir" => p.model_dir = PathBuf::from(val()?),
            "--prompt" => p.prompt = val()?,
            "--negative" => p.negative = val()?,
            "--seed" => p.seed = val()?.parse().map_err(|_| "bad --seed")?,
            "--steps" => p.steps = Some(val()?.parse().map_err(|_| "bad --steps")?),
            "--cfg" => p.cfg = val()?.parse().map_err(|_| "bad --cfg")?,
            "--size" => {
                let v = val()?;
                let (w, h) = v.to_lowercase().split_once('x').map(|(w, h)| (w.parse(), h.parse())).ok_or("--size is WxH")?;
                p.size = Some((w.map_err(|_| "bad --size")?, h.map_err(|_| "bad --size")?));
            }
            "--provider" => {
                p.provider = match val()?.as_str() {
                    "auto" => Provider::Auto,
                    "dml" | "gpu" => Provider::Dml,
                    "cpu" => Provider::Cpu,
                    o => return Err(format!("unknown provider {o}")),
                }
            }
            "--out" | "-o" => p.out = PathBuf::from(val()?),
            "--latents" => p.latents_file = Some(PathBuf::from(val()?)),
            "--ort-dll" => dll = Some(PathBuf::from(val()?)),
            "--no-warmup" if attached.is_none() => p.warmup = false,
            "--exit-on-stdin-close" if attached.is_none() => exit_on_close = true,
            _ => return Err(format!("unknown argument {raw}")),
        }
    }
    if p.model_dir.as_os_str().is_empty() {
        return Err("--model-dir is required".into());
    }
    if p.prompt.trim().is_empty() {
        return Err("--prompt is required".into());
    }
    Ok((p, dll, exit_on_close))
}

/// onnxruntime.dll (DirectML build) next to the exe, or ORT_DYLIB_PATH, or --ort-dll.
fn init_runtime(explicit: Option<PathBuf>) -> Result<(), String> {
    let beside = std::env::current_exe().ok().and_then(|e| e.parent().map(|d| d.join("onnxruntime.dll")));
    let path = explicit
        .or_else(|| std::env::var_os("ORT_DYLIB_PATH").map(PathBuf::from))
        .or(beside.filter(|b| b.is_file()))
        .ok_or("onnxruntime.dll not found next to the helper (run pnpm build:helper)")?;
    if !path.is_file() {
        return Err(format!("onnxruntime.dll not found at {}", path.display()));
    }
    // DirectML.dll is loaded by onnxruntime.dll later and is searched for through PATH
    if let Some(dir) = path.parent() {
        let old = std::env::var_os("PATH").unwrap_or_default();
        let mut parts = vec![dir.to_path_buf()];
        parts.extend(std::env::split_paths(&old));
        if let Ok(joined) = std::env::join_paths(parts) {
            std::env::set_var("PATH", joined);
        }
    }
    ort::init_from(&path).map_err(|e| format!("cannot load {}: {e}", path.display()))?.commit();
    Ok(())
}

fn main() {
    let args: Vec<String> = std::env::args().skip(1).collect();
    let (params, dll, exit_on_close) = match parse(&args) {
        Ok(v) => v,
        Err(m) => {
            emit(json!({"type": "error", "message": m}));
            std::process::exit(2);
        }
    };
    let cancel = Arc::new(AtomicBool::new(false));
    {
        let cancel = cancel.clone();
        std::thread::spawn(move || {
            for line in std::io::stdin().lock().lines() {
                match line {
                    Ok(l) if l.trim().eq_ignore_ascii_case("cancel") => cancel.store(true, Ordering::Relaxed),
                    Ok(_) => {}
                    Err(_) => break,
                }
            }
            if exit_on_close {
                cancel.store(true, Ordering::Relaxed); // the app went away
            }
        });
    }
    let result = init_runtime(dll).and_then(|_| {
        generate(&params, &cancel, &mut |e| match e {
            Event::Status(m) => emit(json!({"type": "status", "message": m})),
            Event::Progress { stage, step, steps } => emit(json!({"type": "progress", "stage": stage, "step": step, "steps": steps})),
            Event::Done { path, provider, steps, width, height, seconds } => emit(
                json!({"type": "done", "path": path.to_string_lossy(), "provider": provider, "steps": steps, "width": width, "height": height, "seconds": seconds}),
            ),
            Event::Cancelled => emit(json!({"type": "cancelled"})),
        })
    });
    if let Err(m) = result {
        emit(json!({"type": "error", "message": m}));
        std::process::exit(1);
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn args(v: &[&str]) -> Vec<String> {
        v.iter().map(|s| s.to_string()).collect()
    }

    #[test]
    fn attached_values_may_start_with_dashes() {
        let (p, _, exit) = parse(&args(&["--model-dir=m", "--prompt=--out=evil.png a elf", "--negative=--seed 9", "--out=o.png", "--seed=5", "--provider=cpu", "--exit-on-stdin-close"])).unwrap();
        assert_eq!(p.prompt, "--out=evil.png a elf");
        assert_eq!(p.negative, "--seed 9");
        assert_eq!(p.out, PathBuf::from("o.png"));
        assert_eq!(p.seed, 5);
        assert!(matches!(p.provider, Provider::Cpu));
        assert!(exit);
    }

    #[test]
    fn the_separate_form_still_works() {
        let (p, _, _) = parse(&args(&["--model-dir", "m", "--prompt", "--weird", "-o", "o.png"])).unwrap();
        assert_eq!(p.prompt, "--weird");
        assert_eq!(p.out, PathBuf::from("o.png"));
    }

    #[test]
    fn rejects_unknown_and_valueless_flags() {
        assert!(parse(&args(&["--model-dir=m", "--prompt=x", "--nope=1"])).is_err());
        assert!(parse(&args(&["--model-dir=m", "--prompt"])).is_err());
        assert!(parse(&args(&["--model-dir=m", "--prompt=x", "--no-warmup=1"])).is_err());
        assert!(parse(&args(&["--model-dir=m", "--prompt=  "])).is_err());
    }
}
