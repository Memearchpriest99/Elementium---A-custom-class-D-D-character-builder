import { describe, expect, it } from 'vitest';
import { backgroundItems, itemName } from './equipment';

describe('itemName', () => {
  it('drops the leading article and capitalises', () => {
    expect(itemName('a quarterstaff')).toBe('Quarterstaff');
    expect(itemName("an explorer's pack")).toBe("Explorer's pack");
    expect(itemName('leather armor')).toBe('Leather armor');
  });
});

describe('backgroundItems', () => {
  it('splits on commas and "and" into capitalised items', () => {
    expect(
      backgroundItems(
        'A crowbar, a set of dark common clothes, and a belt pouch containing 15 gp.',
      ),
    ).toEqual(['A crowbar', 'A set of dark common clothes', 'A belt pouch containing 15 gp']);
  });

  it('keeps commas and "and" inside parentheses together', () => {
    expect(
      backgroundItems(
        "A set of artisan's tools (one of your choice), a letter, and a pouch containing 15 gp (a, b and c)",
      ),
    ).toEqual([
      "A set of artisan's tools (one of your choice)",
      'A letter',
      'A pouch containing 15 gp (a, b and c)',
    ]);
  });

  it('returns an empty list for empty text', () => {
    expect(backgroundItems('')).toEqual([]);
  });
});
