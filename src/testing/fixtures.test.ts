import { describe, expect, it } from 'vitest';
import { validateCharacter } from '../core/character/validate';
import { completeCharacter, D } from './fixtures';

describe('completeCharacter fixture', () => {
  it('has no open choices', () => {
    expect(validateCharacter(completeCharacter(), D)).toEqual([]);
  });
});
