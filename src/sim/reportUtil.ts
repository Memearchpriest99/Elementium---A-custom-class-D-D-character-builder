import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Scenario } from './scenario';

/**
 * Writes a generated report to `docs/reports/<name>` (created if missing), resolved from the working directory.
 * Only with `WRITE_REPORTS=1` (`pnpm sim:legacy`): plain test runs never touch tracked files, and `render` is not called.
 */
export function writeReport(name: string, render: () => string): void {
  if (process.env['WRITE_REPORTS'] !== '1') return;
  const dir = join(process.cwd(), 'docs', 'reports');
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, name), render(), 'utf8');
}

/** One decimal place, the number format of every report table. */
export const f = (n: number) => n.toFixed(1);
/** A scenario at a level and enemy count, no armour class offset. */
export const at = (level: number, targets: number): Scenario => ({ level, targets, acOffset: 0 });
