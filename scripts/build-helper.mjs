// Builds the portrait generator helper and puts it where Tauri bundles it as a sidecar (docs/imagegen-helper.md).
//   pnpm build:helper            cargo build --release in imagegen-helper/, copy the exe to src-tauri/binaries/elementium-imagegen-<triple>.exe,
//                                and make sure src-tauri/binaries/ort/ holds the ONNX Runtime DirectML DLLs
// The DLLs come from ELEMENTIUM_ORT_DIR (a folder with onnxruntime.dll, DirectML.dll, onnxruntime_providers_shared.dll) or are downloaded once
// from NuGet (Microsoft.ML.OnnxRuntime.DirectML 1.24.x, the ONNX Runtime that ort 2.0.0-rc.12 targets, and Microsoft.AI.DirectML).
import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const ORT_VERSION = '1.24.4';
const DML_VERSION = '1.15.4';
const TRIPLE = 'x86_64-pc-windows-msvc';
const root = resolve(import.meta.dirname, '..');
const crate = join(root, 'imagegen-helper');
const bin = join(root, 'src-tauri', 'binaries');
const ortDir = join(bin, 'ort');
const DLLS = ['onnxruntime.dll', 'DirectML.dll', 'onnxruntime_providers_shared.dll'];

execFileSync('cargo', ['build', '--release', '--manifest-path', join(crate, 'Cargo.toml')], { stdio: 'inherit' });
mkdirSync(ortDir, { recursive: true });
copyFileSync(join(crate, 'target', 'release', 'elementium-imagegen.exe'), join(bin, `elementium-imagegen-${TRIPLE}.exe`));

/** Downloads a NuGet package and returns the folder it was extracted to. */
async function nuget(id, version, tmp) {
  const url = `https://api.nuget.org/v3-flatcontainer/${id}/${version}/${id}.${version}.nupkg`;
  console.log('downloading', url);
  const res = await fetch(url);
  if (!res.ok) throw new Error(`download failed: ${res.status} ${url}`);
  const pkg = join(tmp, `${id}.zip`);
  const out = join(tmp, id);
  writeFileSync(pkg, Buffer.from(await res.arrayBuffer()));
  execFileSync('powershell', ['-NoProfile', '-Command', 'Expand-Archive -LiteralPath $env:ORT_ZIP -DestinationPath $env:ORT_OUT -Force'], {
    env: { ...process.env, ORT_ZIP: pkg, ORT_OUT: out },
  });
  return out;
}

const need = ['onnxruntime.dll', 'DirectML.dll'];
if (!need.every((d) => existsSync(join(ortDir, d)))) {
  const given = process.env.ELEMENTIUM_ORT_DIR;
  if (given) {
    for (const d of DLLS) if (existsSync(join(given, d))) copyFileSync(join(given, d), join(ortDir, d));
  } else {
    const tmp = mkdtempSync(join(tmpdir(), 'ort-'));
    const ort = join(await nuget('microsoft.ml.onnxruntime.directml', ORT_VERSION, tmp), 'runtimes', 'win-x64', 'native');
    const dml = join(await nuget('microsoft.ai.directml', DML_VERSION, tmp), 'bin', 'x64-win');
    for (const [dir, files] of [[ort, ['onnxruntime.dll', 'onnxruntime_providers_shared.dll']], [dml, ['DirectML.dll']]]) {
      for (const f of files) {
        const found = existsSync(dir) && readdirSync(dir).find((x) => x.toLowerCase() === f.toLowerCase());
        if (found) copyFileSync(join(dir, found), join(ortDir, f));
        else if (need.includes(f)) throw new Error(`${f} is not in the NuGet package; set ELEMENTIUM_ORT_DIR`);
      }
    }
    rmSync(tmp, { recursive: true, force: true });
  }
}
console.log('helper ready in', bin);
