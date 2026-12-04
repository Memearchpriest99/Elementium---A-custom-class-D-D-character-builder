// Headless Edge screenshot of the running dev server (`pnpm dev` on port 1420), for verifying visual acceptance criteria.
// Usage: pnpm shot [--step=race] [--screen=play] [--focus=3] [--demo] [--hash=raw] [--size=1440x900] [--scale=2]
//                  [--wait=8000] [--out=path.png]
//   --step / --screen / --focus / --demo build the dev-only URL hash (see CLAUDE.md); --hash adds raw hash text
//   (e.g. --hash=char=<url-encoded JSON>). Layout sizes to check: 1440x900, 1366x768, 1280x720, 1920x1080, 2560x1440,
//   1000x650. Use --wait=20000 for a settled tree. Prints the PNG path: open it with Read before ticking a visual criterion.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const HELP = `Usage: pnpm shot [--step=id] [--screen=id] [--focus=1-8] [--demo] [--hash=raw] [--size=WxH] [--scale=n] [--wait=ms] [--out=file.png]
Needs \`pnpm dev\` on port 1420. Hashes work in dev only: #demo loads a sample character, #step=<builder step id>, #screen=<screen>,
#focus=<1-8> zooms onto an element, #char=<url-encoded JSON> loads a character (--hash=char=...). Layout check sizes: 1440x900
(the dev laptop: 2880x1800 at 200%, add --scale=2 for a sharp image), 1366x768, 1280x720, 1920x1080, 2560x1440, 1000x650 (minimum window).
Default wait 8000 ms of virtual time; use --wait=20000 for a settled tree. Prints the PNG path: open it before ticking a visual criterion.`;

const opts = Object.fromEntries(
  process.argv.slice(2).map((a) => {
    const [k, ...v] = a.replace(/^--/, '').split('=');
    return [k, v.length ? v.join('=') : true];
  }),
);
if (opts.help || opts.h) {
  console.log(HELP);
  process.exit(0);
}

const EDGES = [
  process.env.EDGE,
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
].filter(Boolean);
const edge = EDGES.find((p) => existsSync(p));
if (!edge) throw new Error('msedge.exe not found: set the EDGE environment variable to its path');

const base = process.env.SHOT_URL ?? 'http://localhost:1420/';
try {
  await fetch(base);
} catch {
  throw new Error(`No dev server at ${base}: start \`pnpm dev\` first`);
}

const parts = [];
if (opts.demo) parts.push('demo');
for (const k of ['step', 'screen', 'focus']) if (opts[k]) parts.push(`${k}=${opts[k]}`);
if (typeof opts.hash === 'string') parts.push(opts.hash);
const url = base + (parts.length ? '#' + parts.join('&') : '');

const size = String(opts.size ?? '1440x900');
const outDir = join(tmpdir(), 'elementium-shots');
mkdirSync(outDir, { recursive: true });
const out = String(
  opts.out ?? join(outDir, `${parts.join('_').replace(/[^\w=]+/g, '-') || 'home'}-${size}.png`),
);
const profile = mkdtempSync(join(tmpdir(), 'edge-shot-'));
const r = spawnSync(
  edge,
  [
    '--headless=new',
    `--window-size=${size.replace('x', ',')}`,
    `--force-device-scale-factor=${opts.scale ?? 1}`,
    `--virtual-time-budget=${opts.wait ?? 8000}`,
    `--user-data-dir=${profile}`,
    `--screenshot=${out}`,
    url,
  ],
  { encoding: 'utf8', timeout: 120000 },
);
rmSync(profile, { recursive: true, force: true });
if (!existsSync(out)) throw new Error(`Edge produced no screenshot\n${r.stderr}`);
console.log(out);
