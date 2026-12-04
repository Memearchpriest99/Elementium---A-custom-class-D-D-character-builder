//! Model download manager (ticket 08): downloads one tier into a folder with progress, SHA-256 check,
//! resume (HTTP Range) and cancel. Pure of Tauri so it is tested against a local test server.

use crate::model_config::{asset_name, Tier};
use serde::Serialize;
use sha2::{Digest, Sha256};
use std::fs::{self, File, OpenOptions};
use std::io::{Read, Write};
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicBool, Ordering};
use std::time::{Duration, Instant};

#[derive(Debug, Clone, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct Progress {
    pub tier: &'static str,
    pub file: String,
    pub file_index: usize,
    pub file_count: usize,
    pub bytes_done: u64,
    pub bytes_total: u64,
}

#[derive(Debug, PartialEq)]
pub enum DlError {
    Cancelled,
    Unreachable(String),
    Http(String),
    Checksum(String),
    Io(String),
    /// SHA256SUMS.txt listed a path that would leave the tier folder.
    UnsafePath(String),
    /// SHA256SUMS.txt (or another text answer) is bigger than any real one.
    TooLarge(String),
}

impl std::fmt::Display for DlError {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        match self {
            DlError::Cancelled => write!(f, "Download cancelled."),
            DlError::Unreachable(u) => write!(f, "Could not reach the model server at {u}. Check your internet connection; the download can be resumed."),
            DlError::Http(m) => write!(f, "The model server answered with an error: {m}"),
            DlError::Checksum(p) => write!(f, "The downloaded file {p} failed its checksum and was removed. Try again."),
            DlError::Io(m) => write!(f, "Could not write the model files: {m}"),
            DlError::UnsafePath(p) => write!(f, "The model list contains a file path that is not allowed ({p}); nothing was downloaded."),
            DlError::TooLarge(n) => write!(f, "The model server sent an unexpectedly large {n}; nothing was downloaded."),
        }
    }
}

fn io_error(e: std::io::Error) -> DlError {
    DlError::Io(e.to_string())
}

/// Lower-case hex of a digest.
fn to_hex(bytes: &[u8]) -> String {
    bytes.iter().map(|b| format!("{b:02x}")).collect()
}

/// The address of one release file (`base` ends with a slash).
fn asset_url(base: &str, rel_path: &str) -> String {
    format!("{base}{}", asset_name(rel_path))
}

/// Largest SHA256SUMS.txt accepted (the real one is a few hundred bytes).
const MAX_TEXT_BYTES: usize = 1 << 20;

/// A path from SHA256SUMS.txt is only used when it is `<tier>/<name>/...` with plain names: no empty, "." or ".." parts, no backslash,
/// no drive letter or colon, no leading slash. So joined onto the models folder it can only land inside the tier folder.
fn is_safe_tier_path(path: &str, tier: Tier) -> bool {
    let mut parts = path.split('/');
    parts.next() == Some(tier.as_str())
        && parts.clone().next().is_some()
        && parts.all(|p| !p.is_empty() && p != "." && p != ".." && !p.contains(['\\', ':', '\0']))
}

/// Parses `SHA256SUMS.txt` lines ("<hex>  <path>") for one tier: (path relative to the release, hash).
/// A line for this tier whose path is not safe fails the whole list.
pub fn parse_sums(text: &str, tier: Tier) -> Result<Vec<(String, String)>, DlError> {
    let prefix = format!("{}/", tier.as_str());
    let mut out = Vec::new();
    for line in text.lines() {
        let Some((hash, path)) = line.split_once("  ") else { continue };
        let path = path.trim();
        if !path.starts_with(&prefix) {
            continue;
        }
        if !is_safe_tier_path(path, tier) {
            return Err(DlError::UnsafePath(path.to_string()));
        }
        out.push((path.to_string(), hash.trim().to_ascii_lowercase()));
    }
    Ok(out)
}

pub fn tier_dir(root: &Path, tier: Tier) -> PathBuf {
    root.join(tier.as_str())
}

const DONE_MARKER: &str = ".complete";

pub fn is_installed(root: &Path, tier: Tier) -> bool {
    tier_dir(root, tier).join(DONE_MARKER).is_file()
}

/// Installed tiers, in the order of `TIERS`.
pub fn installed_tiers(root: &Path) -> Vec<String> {
    Tier::ALL.iter().filter(|t| is_installed(root, **t)).map(|t| t.as_str().to_string()).collect()
}

pub fn remove_tier(root: &Path, tier: Tier) -> Result<(), DlError> {
    let d = tier_dir(root, tier);
    if d.exists() {
        fs::remove_dir_all(d).map_err(io_error)?;
    }
    Ok(())
}

pub fn sha256_file(path: &Path) -> Result<String, DlError> {
    let mut file = File::open(path).map_err(io_error)?;
    let mut hasher = Sha256::new();
    let mut buf = vec![0u8; 1 << 20];
    loop {
        let n = file.read(&mut buf).map_err(io_error)?;
        if n == 0 {
            break;
        }
        hasher.update(&buf[..n]);
    }
    Ok(to_hex(&hasher.finalize()))
}

fn net_err(base: &str, e: reqwest::Error) -> DlError {
    if e.is_connect() || e.is_timeout() || e.is_request() {
        DlError::Unreachable(base.to_string())
    } else {
        DlError::Http(e.to_string())
    }
}

async fn fetch_text(client: &reqwest::Client, base: &str, name: &str) -> Result<String, DlError> {
    let mut resp = client.get(format!("{base}{name}")).send().await.map_err(|e| net_err(base, e))?;
    if !resp.status().is_success() {
        return Err(DlError::Http(format!("{} for {name}", resp.status())));
    }
    if resp.content_length().is_some_and(|n| n > MAX_TEXT_BYTES as u64) {
        return Err(DlError::TooLarge(name.to_string()));
    }
    let mut body = Vec::new();
    while let Some(chunk) = resp.chunk().await.map_err(|e| net_err(base, e))? {
        if body.len() + chunk.len() > MAX_TEXT_BYTES {
            return Err(DlError::TooLarge(name.to_string()));
        }
        body.extend_from_slice(&chunk);
    }
    String::from_utf8(body).map_err(|_| DlError::Http(format!("{name} is not text")))
}

async fn remote_len(client: &reqwest::Client, base: &str, url: &str) -> Result<u64, DlError> {
    let resp = client.head(url).send().await.map_err(|e| net_err(base, e))?;
    if !resp.status().is_success() {
        return Err(DlError::Http(format!("{} for {url}", resp.status())));
    }
    resp.headers().get(reqwest::header::CONTENT_LENGTH).and_then(|v| v.to_str().ok()).and_then(|v| v.parse().ok()).ok_or_else(|| DlError::Http(format!("no size for {url}")))
}

/// Downloads every file of `tier` from `base` (ending with a slash) into `root/<tier>/`.
/// Partial files are kept as `<file>.part` and resumed with a Range request; each finished file is
/// checked against SHA256SUMS.txt (a bad file is deleted). `cancel` stops it between chunks (partials stay).
pub async fn download_tier(
    base: &str,
    tier: Tier,
    root: &Path,
    cancel: &AtomicBool,
    on_progress: &mut (dyn FnMut(Progress) + Send),
) -> Result<(), DlError> {
    let client = reqwest::Client::builder().connect_timeout(Duration::from_secs(15)).build().map_err(|e| DlError::Http(e.to_string()))?;
    let sums = parse_sums(&fetch_text(&client, base, "SHA256SUMS.txt").await?, tier)?;
    if sums.is_empty() {
        return Err(DlError::Http(format!("the release has no files for tier {}", tier.as_str())));
    }
    let mut sizes = Vec::new();
    for (path, _) in &sums {
        sizes.push(remote_len(&client, base, &asset_url(base, path)).await?);
    }
    let total: u64 = sizes.iter().sum();
    let tdir = tier_dir(root, tier);
    let _ = fs::remove_file(tdir.join(DONE_MARKER));
    let mut done: u64 = 0;
    let mut last = Instant::now() - Duration::from_secs(1);
    for (i, ((path, hash), size)) in sums.iter().zip(&sizes).enumerate() {
        let target = root.join(path);
        if !target.starts_with(&tdir) {
            return Err(DlError::UnsafePath(path.clone())); // parse_sums already refuses these; this is the second lock
        }
        fs::create_dir_all(target.parent().unwrap_or(&tdir)).map_err(io_error)?;
        let progress_at = |bytes_done| Progress { tier: tier.as_str(), file: path.clone(), file_index: i, file_count: sums.len(), bytes_done, bytes_total: total };
        if target.is_file() && sha256_file(&target)? == *hash {
            done += size;
            on_progress(progress_at(done));
            continue;
        }
        let _ = fs::remove_file(&target);
        let part = PathBuf::from(format!("{}.part", target.display()));
        let mut have = fs::metadata(&part).map(|m| m.len()).unwrap_or(0);
        if have > *size {
            let _ = fs::remove_file(&part);
            have = 0;
        }
        if have < *size {
            let url = asset_url(base, path);
            let mut req = client.get(&url);
            if have > 0 {
                req = req.header("Range", format!("bytes={have}-"));
            }
            let mut resp = req.send().await.map_err(|e| net_err(base, e))?;
            let status = resp.status();
            if have > 0 && status.as_u16() == 200 {
                have = 0; // the server ignored Range: start the file over
            } else if !status.is_success() {
                return Err(DlError::Http(format!("{status} for {path}")));
            }
            let mut out = OpenOptions::new().create(true).write(true).append(have > 0).truncate(have == 0).open(&part).map_err(io_error)?;
            let mut got = have;
            while let Some(chunk) = resp.chunk().await.map_err(|e| net_err(base, e))? {
                if cancel.load(Ordering::Relaxed) {
                    return Err(DlError::Cancelled);
                }
                out.write_all(&chunk).map_err(io_error)?;
                got += chunk.len() as u64;
                if last.elapsed() >= Duration::from_millis(100) {
                    last = Instant::now();
                    on_progress(progress_at(done + got));
                }
            }
            out.flush().map_err(io_error)?;
            drop(out);
        }
        if sha256_file(&part)? != *hash {
            let _ = fs::remove_file(&part);
            return Err(DlError::Checksum(path.clone()));
        }
        fs::rename(&part, &target).map_err(io_error)?;
        done += size;
        on_progress(progress_at(done));
    }
    fs::write(tdir.join(DONE_MARKER), b"ok").map_err(io_error)?;
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::io::{BufRead, BufReader};
    use std::net::TcpListener;
    use std::sync::Arc;

    /// Tiny HTTP server over a folder: GET/HEAD with Range support. `cut_after` makes the first GET of a
    /// file hang up after that many body bytes (simulated interruption).
    fn serve(dir: PathBuf, cut_after: Option<usize>) -> (String, Arc<AtomicBool>) {
        let l = TcpListener::bind("127.0.0.1:0").unwrap();
        let base = format!("http://{}/", l.local_addr().unwrap());
        let stop = Arc::new(AtomicBool::new(false));
        let cut = Arc::new(AtomicBool::new(cut_after.is_some()));
        std::thread::spawn(move || {
            for s in l.incoming().flatten() {
                let (dir, cut) = (dir.clone(), cut.clone());
                std::thread::spawn(move || {
                    let mut reader = BufReader::new(s.try_clone().unwrap());
                    let mut s = s;
                    let mut line = String::new();
                    reader.read_line(&mut line).unwrap();
                    let mut p = line.split_whitespace();
                    let (method, path) = (p.next().unwrap().to_string(), p.next().unwrap().trim_start_matches('/').to_string());
                    let mut range = 0usize;
                    loop {
                        let mut header_line = String::new();
                        reader.read_line(&mut header_line).unwrap();
                        if header_line.trim().is_empty() {
                            break;
                        }
                        if let Some(v) = header_line.to_ascii_lowercase().strip_prefix("range: bytes=") {
                            range = v.trim().trim_end_matches('-').parse().unwrap();
                        }
                    }
                    let Ok(body) = fs::read(dir.join(&path)) else {
                        let _ = s.write_all(b"HTTP/1.1 404 Not Found\r\nContent-Length: 0\r\nConnection: close\r\n\r\n");
                        return;
                    };
                    let part = &body[range..];
                    let head = if range > 0 { format!("HTTP/1.1 206 Partial Content\r\nContent-Range: bytes {range}-{}/{}\r\n", body.len() - 1, body.len()) } else { "HTTP/1.1 200 OK\r\n".into() };
                    let _ = s.write_all(format!("{head}Content-Length: {}\r\nConnection: close\r\n\r\n", part.len()).as_bytes());
                    if method == "GET" {
                        if path != "SHA256SUMS.txt" && cut.swap(false, Ordering::SeqCst) {
                            let _ = s.write_all(&part[..cut_after.unwrap().min(part.len())]);
                            return; // hang up mid-body
                        }
                        let _ = s.write_all(part);
                    }
                });
            }
        });
        (base, stop)
    }

    fn release(dir: &Path, bad_hash: bool) {
        let files = [("fp16/a/model.onnx", vec![7u8; 5000]), ("fp16/tok/vocab.json", b"{\"x\":1}".to_vec()), ("int8/a/model.onnx", vec![1u8; 10])];
        let mut sums = String::new();
        for (p, data) in &files {
            fs::write(dir.join(asset_name(p)), data).unwrap();
            let hash = to_hex(&Sha256::digest(data));
            sums += &format!("{}  {p}\n", if bad_hash && p.ends_with("model.onnx") { "0".repeat(64) } else { hash });
        }
        fs::write(dir.join("SHA256SUMS.txt"), sums).unwrap();
    }

    fn tmp(name: &str) -> PathBuf {
        let d = std::env::temp_dir().join(format!("elementium-dl-{name}-{}", std::process::id()));
        let _ = fs::remove_dir_all(&d);
        fs::create_dir_all(&d).unwrap();
        d
    }

    async fn run(base: &str, root: &Path, cancel: &AtomicBool) -> (Result<(), DlError>, Vec<Progress>) {
        let mut events = Vec::new();
        let r = download_tier(base, Tier::Fp16, root, cancel, &mut |p| events.push(p)).await;
        (r, events)
    }

    #[test]
    fn parses_only_the_tier() {
        let v = parse_sums("AB  fp16/x.onnx\ncd  int8/x.onnx\n", Tier::Fp16).unwrap();
        assert_eq!(v, vec![("fp16/x.onnx".to_string(), "ab".to_string())]);
    }

    #[test]
    fn refuses_paths_that_leave_the_tier_folder() {
        for bad in [
            "fp16/../../evil.dll",
            "fp16/a/../../x",
            "fp16/./x",
            "fp16//x",
            "fp16/a\\..\\x",
            "fp16/C:/x",
            "fp16/c:x",
            "fp16/",
            "fp16/a/",
        ] {
            let r = parse_sums(&format!("ab  {bad}\n"), Tier::Fp16);
            assert!(matches!(r, Err(DlError::UnsafePath(_))), "{bad} must be refused");
        }
        // an absolute path or another tier's file does not start with "fp16/" and is simply not this tier's
        assert_eq!(parse_sums("ab  /fp16/x\nab  C:\\fp16\\x\n", Tier::Fp16).unwrap(), vec![]);
        assert!(parse_sums("ab  fp16/unet/model.onnx\n", Tier::Fp16).is_ok());
    }

    #[tokio::test]
    async fn a_hostile_list_downloads_nothing_and_writes_nothing_outside() {
        let (srv, root) = (tmp("srv7"), tmp("root7"));
        fs::write(srv.join("SHA256SUMS.txt"), format!("{}  fp16/../escape.bin\n", "0".repeat(64))).unwrap();
        let (base, _s) = serve(srv, None);
        let (r, _) = run(&base, &root, &AtomicBool::new(false)).await;
        assert!(matches!(r, Err(DlError::UnsafePath(_))));
        assert!(!root.join("escape.bin").exists() && !root.parent().unwrap().join("escape.bin").exists());
    }

    #[tokio::test]
    async fn an_oversized_list_is_refused() {
        let (srv, root) = (tmp("srv8"), tmp("root8"));
        fs::write(srv.join("SHA256SUMS.txt"), vec![b'a'; MAX_TEXT_BYTES + 1]).unwrap();
        let (base, _s) = serve(srv, None);
        let (r, _) = run(&base, &root, &AtomicBool::new(false)).await;
        assert!(matches!(r, Err(DlError::TooLarge(_))));
    }

    #[test]
    fn builds_asset_urls_and_hex() {
        assert_eq!(asset_url("http://h/", "fp16/unet/m.onnx"), "http://h/fp16__unet__m.onnx");
        assert_eq!(to_hex(&[0, 15, 255]), "000fff");
    }

    #[tokio::test]
    async fn downloads_verifies_and_reports_progress() {
        let (srv, root) = (tmp("srv1"), tmp("root1"));
        release(&srv, false);
        let (base, _s) = serve(srv, None);
        let (r, ev) = run(&base, &root, &AtomicBool::new(false)).await;
        assert_eq!(r, Ok(()));
        assert!(is_installed(&root, Tier::Fp16));
        assert!(!is_installed(&root, Tier::Int8), "only the chosen tier is stored");
        assert!(!root.join("int8").exists());
        assert_eq!(fs::read(root.join("fp16/a/model.onnx")).unwrap().len(), 5000);
        let last = ev.last().unwrap();
        assert_eq!((last.bytes_done, last.bytes_total), (5007, 5007));
        assert_eq!(installed_tiers(&root), vec!["fp16"]);
    }

    #[tokio::test]
    async fn resumes_after_an_interruption() {
        let (srv, root) = (tmp("srv2"), tmp("root2"));
        release(&srv, false);
        let (base, _s) = serve(srv, Some(1200));
        let (r, _) = run(&base, &root, &AtomicBool::new(false)).await;
        assert!(r.is_err(), "the cut connection is an error");
        let part = root.join("fp16/a/model.onnx.part");
        let have = fs::metadata(&part).unwrap().len();
        assert!(have > 0 && have < 5000, "partial kept: {have}");
        let (r, _) = run(&base, &root, &AtomicBool::new(false)).await;
        assert_eq!(r, Ok(()));
        assert!(!part.exists());
        assert!(is_installed(&root, Tier::Fp16));
    }

    #[tokio::test]
    async fn bad_checksum_is_removed_and_reported() {
        let (srv, root) = (tmp("srv3"), tmp("root3"));
        release(&srv, true);
        let (base, _s) = serve(srv, None);
        let (r, _) = run(&base, &root, &AtomicBool::new(false)).await;
        assert!(matches!(r, Err(DlError::Checksum(_))));
        assert!(!root.join("fp16/a/model.onnx.part").exists());
        assert!(!is_installed(&root, Tier::Fp16));
    }

    #[tokio::test]
    async fn cancel_stops_and_keeps_partial() {
        let (srv, root) = (tmp("srv4"), tmp("root4"));
        release(&srv, false);
        let (base, _s) = serve(srv, None);
        let (r, _) = run(&base, &root, &AtomicBool::new(true)).await;
        assert_eq!(r, Err(DlError::Cancelled));
        assert!(!is_installed(&root, Tier::Fp16));
    }

    #[tokio::test]
    async fn unreachable_address_gives_a_clear_error() {
        let root = tmp("root5");
        let (r, _) = run("http://127.0.0.1:9/", &root, &AtomicBool::new(false)).await;
        let e = r.unwrap_err();
        assert!(matches!(e, DlError::Unreachable(_)));
        assert!(e.to_string().contains("127.0.0.1:9"));
    }

    #[tokio::test]
    async fn switching_tier_can_remove_the_old_one() {
        let root = tmp("root6");
        fs::create_dir_all(root.join("int8")).unwrap();
        fs::write(root.join("int8/.complete"), b"ok").unwrap();
        assert!(is_installed(&root, Tier::Int8));
        remove_tier(&root, Tier::Int8).unwrap();
        assert!(!is_installed(&root, Tier::Int8));
    }
}
