import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { loadGameData } from '../../../data';
import { AXES6 } from '../axes';
import { callingSummary, elementiumMarkdown, elementiumRows } from './report';

const d = loadGameData();
const rows = elementiumRows(d);

describe('Elementium six-axis report', () => {
  it('scores every representative build at every scored level, finite and non-negative', () => {
    expect(rows.length).toBeGreaterThanOrEqual(48 * 6);
    for (const r of rows)
      for (const v of Object.values(r.scores)) {
        expect(Number.isFinite(v)).toBe(true);
        expect(v).toBeGreaterThanOrEqual(-1e-9);
      }
  });
  it('class-comparison verdict is the conjunction of its axis verdicts', () => {
    for (const r of rows) expect(r.classPass).toBe(AXES6.every((a) => r.verdicts[a].pass));
    const cs = callingSummary(rows);
    expect(Object.keys(cs).sort()).toEqual(['Master', 'Spirit', 'Weaver']);
    expect(Object.keys(cs.Master![5]!)).toEqual([...AXES6]);
  });
  it('writes docs/reports/Elementium6_Report.md only with WRITE_REPORTS=1', () => {
    const md = elementiumMarkdown(rows);
    expect(md).toContain('master-fire-plasma');
    if (process.env['WRITE_REPORTS'] === '1')
      fs.writeFileSync(
        path.join(
          import.meta.dirname,
          '..',
          '..',
          '..',
          '..',
          'docs',
          'reports',
          'Elementium6_Report.md',
        ),
        md,
      );
  });
});
