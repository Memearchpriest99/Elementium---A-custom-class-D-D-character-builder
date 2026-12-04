use std::path::PathBuf;
use tauri::{LogicalSize, Manager};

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
        .invoke_handler(tauri::generate_handler![list_music])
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
