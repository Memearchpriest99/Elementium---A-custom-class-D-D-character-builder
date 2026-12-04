//! Launches the portrait generator helper (a Tauri sidecar, see imagegen-helper/) and relays its JSON lines to the window.
//!
//! Events: `imagegen` with the helper's JSON object ({"type":"progress"|"status"|"done"|"cancelled"|"error",...}). The helper reads
//! the model from `model_dir` (a tier folder: text_encoder, unet, vae_decoder, tokenizer).
use serde::Deserialize;
use std::io::{BufRead, BufReader, Read, Write};
use std::os::windows::process::CommandExt;
use std::path::{Path, PathBuf};
use std::process::{Child, ChildStdin, Command, Stdio};
use std::sync::{Arc, Mutex};
use std::time::Duration;
use tauri::{Emitter, Manager, State};

const CREATE_NO_WINDOW: u32 = 0x0800_0000;
/// A built helper is several MB; build.rs writes an empty placeholder when it has not been built.
const MIN_HELPER_BYTES: u64 = 100_000;

/// Which device runs the model (the helper's `--provider`).
#[derive(Debug, Clone, Copy, PartialEq, Eq, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Provider {
    Auto,
    Dml,
    Cpu,
}

impl Provider {
    fn as_str(self) -> &'static str {
        match self {
            Provider::Auto => "auto",
            Provider::Dml => "dml",
            Provider::Cpu => "cpu",
        }
    }
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct GenerateRequest {
    pub model_dir: String,
    pub prompt: String,
    pub negative: Option<String>,
    pub seed: Option<u64>,
    pub steps: Option<u32>,
    pub cfg: Option<f32>,
    /// "512x640"; default depends on the provider (GPU 512x640, CPU 384x512)
    pub size: Option<String>,
    /// default: auto
    pub provider: Option<Provider>,
    pub out: String,
}

struct Running {
    child: Child,
    stdin: ChildStdin,
    id: u64,
}

#[derive(Default)]
pub struct ImageGen {
    running: Arc<Mutex<Option<Running>>>,
    next_id: Mutex<u64>,
}

/// Checks a request before anything is started: `out` must be a .png file path, and `model_dir` must be an existing folder inside the
/// models folder (so the web page cannot point the helper at arbitrary folders or overwrite non-image files).
pub fn validate_request(req: &GenerateRequest, models_root: &Path) -> Result<(), String> {
    let out = Path::new(&req.out);
    let is_png = out.extension().is_some_and(|x| x.eq_ignore_ascii_case("png"));
    if !is_png || out.file_name().is_none() || out.is_dir() {
        return Err("The portrait must be saved to a .png file.".into());
    }
    let root = std::fs::canonicalize(models_root).map_err(|_| "No portrait model is installed yet.".to_string())?;
    let model = std::fs::canonicalize(&req.model_dir).map_err(|_| "The portrait model folder does not exist.".to_string())?;
    if model == root || !model.starts_with(&root) {
        return Err("The portrait model folder is not inside the app's models folder.".into());
    }
    Ok(())
}

/// The helper's command-line arguments. Values are joined to their flag (`--prompt=...`) so a prompt that starts with `--` is
/// never read as a flag of its own.
fn helper_args(req: &GenerateRequest) -> Vec<String> {
    let mut args = vec![
        format!("--model-dir={}", req.model_dir),
        format!("--prompt={}", req.prompt),
        format!("--out={}", req.out),
        "--exit-on-stdin-close".to_string(),
    ];
    if let Some(v) = &req.negative {
        args.push(format!("--negative={v}"));
    }
    if let Some(v) = req.seed {
        args.push(format!("--seed={v}"));
    }
    if let Some(v) = req.steps {
        args.push(format!("--steps={v}"));
    }
    if let Some(v) = req.cfg {
        args.push(format!("--cfg={v}"));
    }
    if let Some(v) = &req.size {
        args.push(format!("--size={v}"));
    }
    if let Some(v) = req.provider {
        args.push(format!("--provider={}", v.as_str()));
    }
    args
}

const STDERR_TAIL_CHARS: usize = 1500;

/// The last `max` characters of `text`.
fn tail_chars(text: &str, max: usize) -> String {
    let n = text.chars().count();
    text.chars().skip(n.saturating_sub(max)).collect()
}

fn helper_path() -> Result<PathBuf, String> {
    let exe = std::env::current_exe().map_err(|e| e.to_string())?;
    let p = exe.parent().ok_or("no exe folder")?.join("elementium-imagegen.exe");
    match std::fs::metadata(&p) {
        Ok(m) if m.len() >= MIN_HELPER_BYTES => Ok(p),
        _ => Err("The portrait generator is not built in this copy of the app (run pnpm build:helper, then rebuild the app).".into()),
    }
}

/// onnxruntime.dll (DirectML build): bundled resource folder, else next to the helper (the helper checks that itself).
fn runtime_dll(app: &tauri::AppHandle) -> Option<PathBuf> {
    let r = app.path().resource_dir().ok()?.join("imagegen-runtime").join("onnxruntime.dll");
    r.is_file().then_some(r)
}

#[tauri::command]
pub fn imagegen_start(app: tauri::AppHandle, state: State<'_, ImageGen>, req: GenerateRequest) -> Result<(), String> {
    let helper = helper_path()?;
    validate_request(&req, &crate::models_root(&app)?)?;
    let mut slot = state.running.lock().unwrap();
    if slot.is_some() {
        return Err("A portrait is already being generated.".into());
    }
    let mut cmd = Command::new(helper);
    cmd.args(helper_args(&req));
    if let Some(dll) = runtime_dll(&app) {
        cmd.arg("--ort-dll").arg(dll);
    }
    cmd.stdin(Stdio::piped()).stdout(Stdio::piped()).stderr(Stdio::piped()).creation_flags(CREATE_NO_WINDOW);
    let mut child = cmd.spawn().map_err(|e| format!("Cannot start the portrait generator: {e}"))?;
    let stdout = child.stdout.take().ok_or("no helper output")?;
    let stdin = child.stdin.take().ok_or("no helper input")?;
    let stderr = child.stderr.take().ok_or("no helper error output")?;
    let id = {
        let mut n = state.next_id.lock().unwrap();
        *n += 1;
        *n
    };
    *slot = Some(Running { child, stdin, id });
    drop(slot);

    // The helper's stderr is drained (so it never blocks), logged, and its tail is kept for the "ended unexpectedly" message.
    let stderr_tail = Arc::new(Mutex::new(String::new()));
    let stderr_reader = {
        let tail = stderr_tail.clone();
        std::thread::spawn(move || {
            let mut text = String::new();
            let _ = stderr.take(1 << 20).read_to_string(&mut text);
            if !text.trim().is_empty() {
                eprintln!("elementium-imagegen stderr: {}", text.trim());
            }
            *tail.lock().unwrap() = tail_chars(&text, STDERR_TAIL_CHARS);
        })
    };
    let running = state.running.clone();
    std::thread::spawn(move || {
        let mut finished = false;
        for line in BufReader::new(stdout).lines().map_while(Result::ok) {
            if let Ok(v) = serde_json::from_str::<serde_json::Value>(&line) {
                finished |= matches!(v["type"].as_str(), Some("done" | "cancelled" | "error"));
                let _ = app.emit("imagegen", v);
            }
        }
        // the helper's output closed: reap it, and say so if it died without a final message
        let code = running.lock().unwrap().take().filter(|r| r.id == id).and_then(|mut r| r.child.wait().ok());
        let _ = stderr_reader.join();
        if !finished {
            let why = code.map(|c| c.to_string()).unwrap_or_else(|| "stopped".into());
            let detail = stderr_tail.lock().unwrap().trim().to_string();
            let message = if detail.is_empty() { format!("The portrait generator ended unexpectedly ({why}).") } else { format!("The portrait generator ended unexpectedly ({why}): {detail}") };
            let _ = app.emit("imagegen", serde_json::json!({"type": "error", "message": message}));
        }
    });
    Ok(())
}

/// Asks the helper to stop (it answers {"type":"cancelled"}); kills it if it has not stopped after five seconds.
#[tauri::command]
pub fn imagegen_cancel(state: State<'_, ImageGen>) {
    let mut slot = state.running.lock().unwrap();
    let Some(r) = slot.as_mut() else { return };
    let _ = writeln!(r.stdin, "cancel");
    let _ = r.stdin.flush();
    let id = r.id;
    let running = state.running.clone();
    std::thread::spawn(move || {
        std::thread::sleep(Duration::from_secs(5));
        if let Some(r) = running.lock().unwrap().as_mut() {
            if r.id == id {
                let _ = r.child.kill();
            }
        }
    });
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::fs;

    fn request(model_dir: &str, out: &str) -> GenerateRequest {
        GenerateRequest { model_dir: model_dir.into(), prompt: "--out=C:/evil.png a portrait".into(), negative: Some("--model-dir x".into()), seed: Some(3), steps: None, cfg: None, size: None, provider: Some(Provider::Cpu), out: out.into() }
    }

    fn scratch(name: &str) -> PathBuf {
        let d = std::env::temp_dir().join(format!("elementium-ig-{name}-{}", std::process::id()));
        let _ = fs::remove_dir_all(&d);
        fs::create_dir_all(d.join("models/fp16")).unwrap();
        d
    }

    #[test]
    fn values_are_joined_to_their_flag() {
        let args = helper_args(&request("m", "o.png"));
        assert!(args.contains(&"--prompt=--out=C:/evil.png a portrait".to_string()));
        assert!(args.contains(&"--negative=--model-dir x".to_string()));
        assert!(args.contains(&"--provider=cpu".to_string()));
        assert!(args.iter().all(|a| a.starts_with("--")), "every argument is a flag with its value attached: {args:?}");
    }

    #[test]
    fn accepts_a_model_folder_inside_the_models_root_and_a_png() {
        let d = scratch("ok");
        let m = d.join("models/fp16");
        assert_eq!(validate_request(&request(m.to_str().unwrap(), "C:/x/portrait.PNG"), &d.join("models")), Ok(()));
    }

    #[test]
    fn refuses_other_output_files_and_other_folders() {
        let d = scratch("bad");
        let models = d.join("models");
        let m = models.join("fp16");
        for out in ["C:/x/character.json", "C:/x/tool.exe", "C:/x/noext", "C:/x/.png.exe", ""] {
            assert!(validate_request(&request(m.to_str().unwrap(), out), &models).is_err(), "{out}");
        }
        fs::create_dir_all(d.join("elsewhere")).unwrap();
        assert!(validate_request(&request(d.join("elsewhere").to_str().unwrap(), "a.png"), &models).is_err());
        assert!(validate_request(&request(models.to_str().unwrap(), "a.png"), &models).is_err(), "the root itself is not a tier folder");
        let dotdot = format!("{}/../elsewhere", m.display());
        assert!(validate_request(&request(&dotdot, "a.png"), &models).is_err());
        assert!(validate_request(&request(d.join("missing").to_str().unwrap(), "a.png"), &models).is_err());
    }

    #[test]
    fn keeps_the_end_of_stderr() {
        assert_eq!(tail_chars("abcdef", 3), "def");
        assert_eq!(tail_chars("ab", 5), "ab");
    }
}
