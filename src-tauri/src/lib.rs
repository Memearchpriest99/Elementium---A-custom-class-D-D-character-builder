mod hardware;
mod imagegen;
mod model_config;
mod model_download;

use std::path::PathBuf;
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Arc, Mutex};
use tauri::{Emitter, LogicalSize, Manager};

/// The running model download's cancel flag (only one download at a time).
#[derive(Default)]
struct DownloadState(Mutex<Option<Arc<AtomicBool>>>);

pub(crate) fn models_root(app: &tauri::AppHandle) -> Result<PathBuf, String> {
    app.path().app_data_dir().map(|d| d.join("models")).map_err(|e| e.to_string())
}

/// Where the model tiers come from (the one config value).
#[tauri::command]
fn model_base_url() -> String {
    model_config::MODEL_BASE_URL.to_string()
}

/// Tiers that are fully downloaded, plus the folder they live in.
#[tauri::command]
fn model_status(app: tauri::AppHandle) -> Result<(String, Vec<String>), String> {
    let root = models_root(&app)?;
    let installed = model_download::installed_tiers(&root);
    Ok((root.to_string_lossy().into_owned(), installed))
}

/// Downloads `tier` (an unknown tier name is rejected when the argument is deserialised; emits `model-download-progress` events). With `remove_others` the other tiers are deleted
/// once this one is complete. Resolves when done; rejects with a readable message (also on cancel).
#[tauri::command]
async fn model_download(app: tauri::AppHandle, state: tauri::State<'_, DownloadState>, tier: model_config::Tier, remove_others: bool) -> Result<(), String> {
    let root = models_root(&app)?;
    let cancel = Arc::new(AtomicBool::new(false));
    {
        let mut slot = state.0.lock().unwrap();
        if slot.is_some() {
            return Err("A model download is already running.".into());
        }
        *slot = Some(cancel.clone());
    }
    let app2 = app.clone();
    let res = model_download::download_tier(model_config::MODEL_BASE_URL, tier, &root, &cancel, &mut move |p| {
        let _ = app2.emit("model-download-progress", p);
    })
    .await;
    *state.0.lock().unwrap() = None;
    res.map_err(|e| e.to_string())?;
    if remove_others {
        for t in model_config::Tier::ALL.into_iter().filter(|t| *t != tier) {
            model_download::remove_tier(&root, t).map_err(|e| e.to_string())?;
        }
    }
    Ok(())
}

/// Stops the running download (partial files are kept so it can resume).
#[tauri::command]
fn model_cancel(state: tauri::State<'_, DownloadState>) {
    if let Some(c) = state.0.lock().unwrap().as_ref() {
        c.store(true, Ordering::Relaxed);
    }
}

/// Deletes a downloaded tier (and any partial files).
#[tauri::command]
fn model_remove(app: tauri::AppHandle, tier: model_config::Tier) -> Result<(), String> {
    model_download::remove_tier(&models_root(&app)?, tier).map_err(|e| e.to_string())
}

/// GPU adapters (DXGI dedicated VRAM), RAM and thread count for the portrait tier choice.
#[tauri::command]
async fn hardware_report() -> hardware::HardwareReport {
    tauri::async_runtime::spawn_blocking(hardware::report).await.unwrap_or_else(|_| hardware::report())
}

/// Short CPU speed test (about 0.3 s, GFLOPS over all threads) used for the "about N minutes" estimate.
#[tauri::command]
async fn cpu_benchmark() -> f64 {
    tauri::async_runtime::spawn_blocking(hardware::cpu_benchmark).await.unwrap_or(0.0)
}

/// Every `.mp3` in the `bgm` folder, as absolute paths. The folder is looked up in the bundled
/// resources, next to the exe, and in the project root (for `tauri dev` and unbundled release builds).
#[tauri::command]
fn list_music(app: tauri::AppHandle) -> Vec<String> {
    let mut dirs: Vec<PathBuf> = Vec::new();
    if let Ok(r) = app.path().resource_dir() {
        dirs.push(r.join("bgm"));
    }
    if let Ok(exe) = std::env::current_exe() {
        for a in exe.ancestors().skip(1).take(5) {
            dirs.push(a.join("bgm"));
        }
    }
    let Some(dir) = dirs.into_iter().find(|d| d.is_dir()) else { return Vec::new() };
    let mut files: Vec<String> = std::fs::read_dir(dir)
        .map(|rd| {
            rd.flatten()
                .map(|e| e.path())
                .filter(|p| p.extension().is_some_and(|x| x.eq_ignore_ascii_case("mp3")))
                .map(|p| p.to_string_lossy().into_owned())
                .collect()
        })
        .unwrap_or_default();
    files.sort();
    files
}

pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .manage(DownloadState::default())
        .manage(imagegen::ImageGen::default())
        .invoke_handler(tauri::generate_handler![list_music, model_base_url, model_status, model_download, model_cancel, model_remove, hardware_report, cpu_benchmark, imagegen::imagegen_start, imagegen::imagegen_cancel])
        .setup(|app| {
            // Size the windowed mode to the screen it opens on (85% of its work area, at least the minimum size), centre it,
            // then go fullscreen; leaving fullscreen (F or Alt+Enter) restores this size, so it fits any monitor.
            if let Some(win) = app.get_webview_window("main") {
                if let Ok(Some(m)) = win.current_monitor() {
                    let scale = m.scale_factor();
                    let area = m.work_area().size.to_logical::<f64>(scale);
                    let w = (area.width * 0.85).max(800.0).min(area.width);
                    let h = (area.height * 0.85).max(560.0).min(area.height);
                    let _ = win.set_size(LogicalSize::new(w, h));
                    let _ = win.center();
                }
                let _ = win.set_fullscreen(true);
                let _ = win.show();
            }
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running the Elementium app");
}
