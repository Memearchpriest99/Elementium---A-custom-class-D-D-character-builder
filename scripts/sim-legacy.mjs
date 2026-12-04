// Regenerates the legacy sim reports: docs/reports/{Air,Earth,Fire,Spirit,Support,Weaver,WhatIf}_Report.md.
// The writes live in each suite's afterAll, gated by WRITE_REPORTS=1, so plain test runs never touch tracked files.
import { spawnSync } from 'node:child_process';

const suites = ['src/sim/air.test.ts', 'src/sim/earth.test.ts', 'src/sim/fire.test.ts', 'src/sim/spirit.test.ts', 'src/sim/support.test.ts', 'src/sim/weaver.test.ts', 'src/sim/whatIf.test.ts'];
const r = spawnSync('pnpm', ['vitest', 'run', ...suites], {
  stdio: 'inherit',
  shell: true,
  env: { ...process.env, WRITE_REPORTS: '1' },
});
process.exit(r.status ?? 1);
