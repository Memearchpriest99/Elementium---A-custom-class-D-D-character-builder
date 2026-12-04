import { describe, expect, it } from 'vitest';
import { skillLabel } from './skills';

describe('skillLabel', () => {
  it('appends the ability', () => {
    expect(skillLabel('insight')).toBe('Insight (Wis)');
    expect(skillLabel('religion')).toBe('Religion (Int)');
    expect(skillLabel('sleight of hand')).toBe('Sleight of Hand (Dex)');
  });
});
