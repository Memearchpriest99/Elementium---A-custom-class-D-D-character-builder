// Merge a ticket branch into the current (integration) branch with --no-ff and gate it on `pnpm check`.
// Usage: node scripts/merge-ticket.mjs <branch>     (env MERGE_TICKET_CHECK overrides the check command)
// Two branches can merge cleanly and still break typecheck together (duplicate imports), so the merge is
// staged (--no-commit), checked, and only then committed. If the check fails the merge is aborted and the
// branch is left exactly as it was.
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

// git hooks export GIT_DIR / GIT_INDEX_FILE etc.; drop them so cwd alone decides which repo is touched
export const cleanEnv = () =>
  Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('GIT_')));
const run = (cmd, args, cwd) =>
  spawnSync(cmd, args, { cwd, encoding: 'utf8', shell: false, env: cleanEnv() });
const git = (cwd, ...args) => run('git', args, cwd);

/** @returns {{ok: boolean, reason?: string}} */
export function mergeTicket(
  branch,
  {
    cwd = process.cwd(),
    check = process.env.MERGE_TICKET_CHECK || 'pnpm check',
    log = console.log,
  } = {},
) {
  if (!branch) return { ok: false, reason: 'usage: merge-ticket <branch>' };
  const current = git(cwd, 'rev-parse', '--abbrev-ref', 'HEAD').stdout.trim();
  if (git(cwd, 'rev-parse', '--verify', '--quiet', branch + '^{commit}').status !== 0)
    return { ok: false, reason: `unknown branch ${branch}` };
  if (git(cwd, 'status', '--porcelain', '--untracked-files=no').stdout.trim())
    return { ok: false, reason: 'working tree is not clean: commit or discard changes first' };
  const before = git(cwd, 'rev-parse', 'HEAD').stdout.trim();

  const merge = git(cwd, 'merge', '--no-ff', '--no-commit', branch);
  const mergeInProgress = git(cwd, 'rev-parse', '--verify', '--quiet', 'MERGE_HEAD').status === 0;
  if (merge.status !== 0) {
    if (mergeInProgress) git(cwd, 'merge', '--abort');
    return {
      ok: false,
      reason: `merge of ${branch} into ${current} failed (conflicts); aborted\n${merge.stdout}`,
    };
  }
  if (!mergeInProgress) return { ok: true, reason: `${current} already contains ${branch}` };

  log(`Merged ${branch} into ${current} (uncommitted); running: ${check}`);
  const res = spawnSync(check, { cwd, shell: true, stdio: 'inherit', env: cleanEnv() });
  if (res.status !== 0) {
    git(cwd, 'merge', '--abort');
    git(cwd, 'reset', '--hard', before);
    return {
      ok: false,
      reason: `check failed after merging ${branch}; merge aborted, ${current} restored`,
    };
  }
  // the check already ran, so skip the pre-commit hook; the default merge message is "Merge branch '<branch>' into <current>"
  const commit = git(cwd, 'commit', '--no-edit', '--no-verify');
  if (commit.status !== 0) {
    git(cwd, 'merge', '--abort');
    return { ok: false, reason: 'commit failed: ' + commit.stderr + commit.stdout };
  }
  return {
    ok: true,
    reason: `merged ${branch} into ${current}: ${git(cwd, 'rev-parse', '--short', 'HEAD').stdout.trim()}`,
  };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const r = mergeTicket(process.argv[2]);
  console.log((r.ok ? 'OK: ' : 'FAILED: ') + r.reason);
  process.exit(r.ok ? 0 : 1);
}
