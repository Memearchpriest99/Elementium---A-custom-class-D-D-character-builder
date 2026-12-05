// Builds the clean copy of the project for the public GitHub repo (see the memory note public-repo-no-third-party).
//
//   node scripts/publish-public.mjs [--push] [--message "text"] [--src <dir>] [--work <dir>] [--no-exclude]
//
// Default is a dry run: archive HEAD, drop third-party paths, clone the public repo, put the clean tree on top of
// its history (keeping its README.md), run the guard, print the file-list diff and write report.txt. Nothing is
// committed or pushed. --push commits under the GitHub noreply identity and pushes to main.
//   --src <dir>     use a directory instead of "git archive HEAD" (guard tests in a scratch copy)
//   --no-exclude    skip the exclusion step (guard self-test: proves the guard catches a banned path)
//   --work <dir>    work folder (default: <tmp>/elementium-public)
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve, relative, sep } from 'node:path';

const PUBLIC_URL = 'https://github.com/Memearchpriest99/Elementium---A-custom-class-D-D-character-builder';
const BRANCH = 'main';
const IDENTITY = { name: 'Memearchpriest99', email: 'Memearchpriest99@users.noreply.github.com' };
// Third-party files (bgm, 5e snapshot, official sheet, stock images): never published.
// src/assets/fonts/private holds the personal-use Modesto and the Pangea trial: the public copy uses the open set instead.
const EXCLUDED = ['bgm', 'src/data/5e', 'src/assets/dnd5e-character-sheet.pdf', 'assets', 'src/assets/fonts/private'];
// Private font set -> open font set: the .open file is copied over the private one, then removed.
const FONT_SWAPS = [
  ['src/ui/fonts.open.css', 'src/ui/fonts.css'],
  ['src/export/printFonts.open.ts', 'src/export/printFonts.ts'],
];
// A licensed-font file name or trial marker anywhere in the public tree (path or text) fails the guard.
const BANNED_FONT = /modestocondensed|fwtrial|pangea/;
const BANNED_EXT = ['.onnx', '.safetensors', '.dll'];
const KEEP_FROM_PUBLIC = ['README.md'];

const git = (args, cwd) => execFileSync('git', args, { cwd, encoding: 'utf8', maxBuffer: 1 << 28 }).trim();

/** Every file under root as a forward-slash relative path. */
function listFiles(root, skip = () => false) {
  const out = [];
  const walk = (dir) => {
    for (const name of readdirSync(dir)) {
      const full = join(dir, name);
      const rel = relative(root, full).split(sep).join('/');
      if (skip(rel)) continue;
      if (statSync(full).isDirectory()) walk(full);
      else out.push(rel);
    }
  };
  walk(root);
  return out.sort();
}

const underBanned = (rel) => EXCLUDED.some((p) => rel === p || rel.startsWith(p + '/'));

/** Returns a list of problems found in the tree at root; empty means clean. */
function guard(root, bannedDomains) {
  const problems = [];
  for (const rel of listFiles(root, (r) => r === '.git')) {
    if (underBanned(rel)) problems.push(`banned path: ${rel}`);
    const lower = rel.toLowerCase();
    if (BANNED_EXT.some((e) => lower.endsWith(e))) problems.push(`banned file type: ${rel}`);
    if (BANNED_FONT.test(lower)) problems.push(`licensed font in path: ${rel}`);
    const text = readFileSync(join(root, rel)).toString('latin1').toLowerCase();
    if (!rel.startsWith('docs/') && rel !== 'scripts/publish-public.mjs' && BANNED_FONT.test(text)) problems.push(`licensed font name in: ${rel}`);
    for (const d of bannedDomains) if (text.includes(d)) problems.push(`owner email domain "${d}" in: ${rel}`);
  }
  return problems;
}

function main() {
  const argv = process.argv.slice(2);
  const flag = (n) => argv.includes(n);
  const val = (n) => (argv.includes(n) ? argv[argv.indexOf(n) + 1] : undefined);
  const work = resolve(val('--work') ?? join(tmpdir(), 'elementium-public'));
  const clean = join(work, 'clean');
  const pub = join(work, 'public');
  rmSync(work, { recursive: true, force: true });
  mkdirSync(clean, { recursive: true });

  // 1. the project tree: tracked files of HEAD, or a given folder
  if (val('--src')) {
    cpSync(resolve(val('--src')), clean, {
      recursive: true,
      filter: (s) => !/[\\/](\.git|node_modules)([\\/]|$)/.test(s),
    });
  } else {
    const tar = join(work, 'head.tar');
    execFileSync('git', ['archive', '--format=tar', '-o', tar, 'HEAD']);
    execFileSync('tar', ['-xf', '../head.tar'], { cwd: clean }); // relative paths: GNU tar reads "C:" as a host
    rmSync(tar);
  }

  // 2. drop third-party paths
  if (!flag('--no-exclude')) {
    for (const p of EXCLUDED) rmSync(join(clean, p), { recursive: true, force: true });
    for (const [from, to] of FONT_SWAPS) {
      cpSync(join(clean, from), join(clean, to));
      rmSync(join(clean, from));
    }
  }

  // 3. public repo with its history; our tree replaces everything except the public README
  git(['-c', 'core.autocrlf=false', 'clone', '-q', '--branch', BRANCH, PUBLIC_URL, pub]);
  for (const name of readdirSync(pub)) if (name !== '.git' && !KEEP_FROM_PUBLIC.includes(name)) rmSync(join(pub, name), { recursive: true, force: true });
  cpSync(clean, pub, { recursive: true, filter: (s) => !KEEP_FROM_PUBLIC.some((k) => s === join(clean, k)) });

  // 4. guard (aborts before anything is committed)
  const domains = new Set();
  const email = (() => { try { return git(['config', 'user.email']); } catch { return ''; } })();
  if (email.includes('@')) domains.add(email.split('@')[1].toLowerCase());
  if (process.env.PUBLISH_BANNED_DOMAIN) domains.add(process.env.PUBLISH_BANNED_DOMAIN.toLowerCase());
  const problems = guard(pub, [...domains]);
  if (problems.length) {
    console.error('GUARD FAILED, nothing committed or pushed:\n  ' + problems.join('\n  '));
    process.exit(1);
  }

  // 5. report
  git(['add', '-A'], pub);
  const status = git(['status', '--short'], pub);
  const stat = git(['diff', '--cached', '--shortstat'], pub);
  const files = listFiles(pub, (r) => r === '.git').length;
  const report = [
    `Public copy: ${files} files in ${pub}`,
    `Excluded: ${EXCLUDED.join(', ')}`,
    `Guard: passed (no banned path, ${BANNED_EXT.join('/')} file or domain ${[...domains].join(', ') || '(none)'})`,
    `Change against public ${BRANCH}: ${stat || 'none'}`,
    status || '(no file changes)',
  ].join('\n');
  writeFileSync(join(work, 'report.txt'), report + '\n');
  console.log(report);

  if (!flag('--push')) {
    console.log(`\nDry run: nothing committed or pushed. Report: ${join(work, 'report.txt')}`);
    return;
  }
  if (!status) { console.log('Nothing to publish.'); return; }
  const env = { ...process.env, GIT_AUTHOR_NAME: IDENTITY.name, GIT_AUTHOR_EMAIL: IDENTITY.email, GIT_COMMITTER_NAME: IDENTITY.name, GIT_COMMITTER_EMAIL: IDENTITY.email };
  execFileSync('git', ['-c', `user.name=${IDENTITY.name}`, '-c', `user.email=${IDENTITY.email}`, 'commit', '--no-verify', '-m', val('--message') ?? 'Update from the local project'], { cwd: pub, env, stdio: 'inherit' });
  execFileSync('git', ['push', 'origin', BRANCH], { cwd: pub, stdio: 'inherit' });
}

main();
