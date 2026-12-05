import { describe, expect, it } from 'vitest';
import { ticketProblems } from '../../scripts/check-tickets.mjs';

const t = (status: string, box: string) => `# T\n\n**Status:** ${status}\n\n${box}\n`;

describe('ticket status guard', () => {
  it('flags an unticked box on a resolved ticket', () => {
    expect(ticketProblems(t('resolved', '- [ ] Do it'))).toHaveLength(1);
  });
  it('accepts "not verified" on the box', () => {
    expect(ticketProblems(t('resolved', '- [ ] Do it (not verified: no screenshot)'))).toEqual([]);
  });
  it('accepts ticked boxes', () => {
    expect(ticketProblems(t('resolved', '- [x] Do it'))).toEqual([]);
  });
  it('ignores tickets that are not resolved', () => {
    expect(ticketProblems(t('ready-for-agent', '- [ ] Do it'))).toEqual([]);
  });
});
