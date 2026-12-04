// Regenerates docs/reports/Baseline_Report.md and src/data/baseline.json from src/sim/v2/builds/*.json.
// The writes live in the baseline test, gated by WRITE_REPORTS=1, so plain test runs never touch tracked files.
import { spawnSync } from 'node:child_process';

const r = spawnSync('pnpm', ['vitest', 'run', 'src/sim/v2/baseline.test.ts'], {
  stdio: 'inherit',
  shell: true,
  env: { ...process.env, WRITE_REPORTS: '1' },
});
process.exit(r.status ?? 1);
