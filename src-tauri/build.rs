use std::path::Path;

fn main() {
    // The portrait generator helper is a sidecar built separately (pnpm build:helper, see docs/imagegen-helper.md). Tauri refuses to build
    // when a declared sidecar file is missing, so an empty placeholder keeps the app building; the app reports that the helper is not built.
    let triple = std::env::var("TARGET").unwrap_or_else(|_| "x86_64-pc-windows-msvc".into());
    let sidecar = Path::new("binaries").join(format!("elementium-imagegen-{triple}.exe"));
    if !sidecar.exists() {
        let _ = std::fs::create_dir_all("binaries");
        let _ = std::fs::write(&sidecar, b"");
        println!("cargo:warning=imagegen helper not built: wrote an empty placeholder at {} (run pnpm build:helper)", sidecar.display());
    }
    println!("cargo:rerun-if-changed=binaries");
    tauri_build::build()
}
