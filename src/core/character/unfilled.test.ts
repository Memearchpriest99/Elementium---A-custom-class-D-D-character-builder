import { describe, expect, it } from 'vitest';
import { newCharacter } from './character';
import { unfilledLabel, unfilledSections, validateCharacter } from './validate';
import { loadGameData } from '../../data';
const DATA = loadGameData();
import { completeCharacter } from '../../testing/fixtures';

describe('unfilled sections', () => {
  it('counts several open choices of one step as one section', () => {
    const issues = [
      { step: 'equipment', message: 'a' },
      { step: 'equipment', message: 'b' },
      { step: 'equipment', message: 'c' },
      { step: 'equipment', message: 'd' },
    ] as const;
    expect(unfilledSections(issues)).toEqual(['equipment']);
  });
  it('wording', () => {
    expect(unfilledLabel(1)).toBe('1 section unfilled');
    expect(unfilledLabel(3)).toBe('3 sections unfilled');
  });
  it('chakra counts from level 2 until spent, never at level 1', () => {
    const full = completeCharacter();
    const l1 = { ...full, level: 1, taken: ['start'] };
    expect(unfilledSections(validateCharacter(l1, DATA))).not.toContain('tree');
    const l2 = { ...full, level: 2, taken: ['start'] };
    expect(unfilledSections(validateCharacter(l2, DATA))).toContain('tree');
    expect(unfilledSections(validateCharacter(newCharacter(), DATA)).length).toBeGreaterThan(0);
  });
});
