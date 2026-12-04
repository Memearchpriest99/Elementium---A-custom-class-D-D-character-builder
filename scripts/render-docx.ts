// Renders docs/design/Elementium_4.docx to PDF (and PNG pages when PyMuPDF is available) with LibreOffice.
// Usage: node scripts/render-docx.ts [outDir]   (set SOFFICE to the soffice executable if it is not found)
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const docx = path.resolve(import.meta.dirname, '../docs/design/Elementium_4.docx');
const out = path.resolve(process.argv[2] ?? path.join(os.tmpdir(), 'elementium-docx'));
fs.mkdirSync(out, { recursive: true });

const candidates = [
  process.env.SOFFICE,
  'C:/Program Files/LibreOffice/program/soffice.exe',
  path.join(os.tmpdir(), 'lo-extract/program/soffice.exe'),
  'soffice',
].filter((c): c is string => Boolean(c));
const soffice = candidates.find((c) => c === 'soffice' || fs.existsSync(c));
const probe = soffice ? spawnSync(soffice, ['--version']) : undefined;
if (!soffice || probe?.error) {
  console.log('LibreOffice not found (set SOFFICE); nothing rendered.');
  process.exit(0);
}
const profile = 'file:///' + path.join(os.tmpdir(), 'lo-profile').replaceAll(path.sep, '/');
execFileSync(
  soffice,
  [`-env:UserInstallation=${profile}`, '--headless', '--convert-to', 'pdf', '--outdir', out, docx],
  {
    stdio: 'inherit',
  },
);
const pdf = path.join(out, 'Elementium_4.pdf');
console.log('PDF:', pdf);

const py = `import sys, pymupdf
d = pymupdf.open(sys.argv[1])
for i, p in enumerate(d):
    p.get_pixmap(dpi=80).save(f"{sys.argv[2]}/page{i+1:02d}.png")
print(len(d), "pages")`;
const r = spawnSync('python', ['-I', '-c', py, pdf, out], { encoding: 'utf8' });
console.log(
  r.status === 0 ? `PNG pages in ${out} (${r.stdout.trim()})` : 'PyMuPDF not available: PDF only.',
);
