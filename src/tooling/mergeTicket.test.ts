// @vitest-environment node
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, readFileSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { cleanEnv, mergeTicket } from '../../scripts/merge-ticket.mjs';

const g = (cwd: string, ...a: string[]) =>
  execFileSync('git', a, { cwd, encoding: 'utf8', env: cleanEnv() }).trim();
const CHECK = 'node check.mjs';
// stand-in for pnpm check: fails when any file imports the same name twice (the real breakage agents hit)
const CHECK_SRC = `import fs from 'node:fs';
const t = fs.readFileSync('app.ts', 'utf8').split('\\n').filter((l) => l.startsWith('import '));
process.exit(new Set(t).size === t.length ? 0 : 1);
`;

function repo() {
  const d = mkdtempSync(join(tmpdir(), 'merge-ticket-'));
  g(d, 'init', '-q', '-b', 'integration');
  g(d, 'config', 'user.email', 't@example.com');
  g(d, 'config', 'user.name', 't');
  g(d, 'config', 'core.autocrlf', 'false');
  writeFileSync(join(d, 'check.mjs'), CHECK_SRC);
  writeFileSync(join(d, 'app.ts'), "import a from 'a';\n\nexport {};\n\n// end\n");
  g(d, 'add', '.');
  g(d, 'commit', '-qm', 'base');
  return d;
}
function branch(d: string, name: string, edit: (s: string) => string) {
  g(d, 'checkout', '-q', '-b', name, 'integration');
  const f = join(d, 'app.ts');
  writeFileSync(f, edit(readFileSync(f, 'utf8')));
  g(d, 'commit', '-qam', name);
  g(d, 'checkout', '-q', 'integration');
}

describe('merge-ticket', () => {
  it('merges with --no-ff and the standard message when the check passes', () => {
    const d = repo();
    branch(d, 't1', (s) => s.replace('// end', '// one'));
    const r = mergeTicket('t1', { cwd: d, check: CHECK, log: () => {} });
    expect(r.ok).toBe(true);
    expect(g(d, 'log', '-1', '--format=%P').split(' ')).toHaveLength(2);
    expect(g(d, 'log', '-1', '--format=%s')).toBe("Merge branch 't1' into integration");
  });

  it('aborts and restores the branch when two clean merges break the check together', () => {
    const d = repo();
    branch(d, 't1', (s) =>
      s.replace("import a from 'a';", "import a from 'a';\nimport b from 'b';"),
    );
    branch(d, 't2', (s) => s.replace('export {};', "import b from 'b';\nexport {};"));
    expect(mergeTicket('t1', { cwd: d, check: CHECK, log: () => {} }).ok).toBe(true);
    const head = g(d, 'rev-parse', 'HEAD');
    const r = mergeTicket('t2', { cwd: d, check: CHECK, log: () => {} });
    expect(r.ok).toBe(false);
    expect(g(d, 'rev-parse', 'HEAD')).toBe(head);
    expect(g(d, 'status', '--porcelain')).toBe('');
    expect(readdirSync(join(d, '.git')).includes('MERGE_HEAD')).toBe(false);
  });

  it('aborts cleanly on conflicts and refuses a dirty tree', () => {
    const d = repo();
    branch(d, 't1', (s) => s.replace('// end', '// x'));
    branch(d, 't2', (s) => s.replace('// end', '// y'));
    mergeTicket('t1', { cwd: d, check: CHECK, log: () => {} });
    const head = g(d, 'rev-parse', 'HEAD');
    expect(mergeTicket('t2', { cwd: d, check: CHECK, log: () => {} }).ok).toBe(false);
    expect(g(d, 'rev-parse', 'HEAD')).toBe(head);
    expect(g(d, 'status', '--porcelain')).toBe('');
    writeFileSync(join(d, 'app.ts'), 'dirty');
    expect(mergeTicket('t2', { cwd: d, check: CHECK, log: () => {} }).reason).toMatch(/not clean/);
  });
});
