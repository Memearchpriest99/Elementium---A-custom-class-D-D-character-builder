import { describe, expect, it } from 'vitest';
import { loadCharacter, newCharacter, CharacterSchema } from './character';

describe('play page fields', () => {
  it('default to empty values on a new character', () => {
    const c = newCharacter();
    expect(c).toMatchObject({
      portrait: '',
      appearance: '',
      notes: '',
      backstory: '',
      currentHp: null,
      tempHp: 0,
    });
  });

  it('old saves without the fields load with the defaults', () => {
    const old: Record<string, unknown> = { ...newCharacter({ name: 'Old' }) };
    for (const k of ['portrait', 'appearance', 'notes', 'backstory', 'currentHp', 'tempHp'])
      delete old[k];
    expect(loadCharacter(old)).toMatchObject({
      name: 'Old',
      portrait: '',
      appearance: '',
      notes: '',
      currentHp: null,
      tempHp: 0,
    });
  });

  it('round-trip through a save', () => {
    const c = newCharacter({
      portrait: 'data:image/png;base64,AAAA',
      appearance: 'Tall, scarred',
      notes: 'Owes the guild 5 gp',
      backstory: 'Raised by monks',
      currentHp: 7,
      tempHp: 3,
    });
    expect(loadCharacter(JSON.parse(JSON.stringify(c)))).toEqual(c);
  });

  it('rejects negative or fractional hit points', () => {
    const base = newCharacter();
    expect(CharacterSchema.safeParse({ ...base, currentHp: -1 }).success).toBe(false);
    expect(CharacterSchema.safeParse({ ...base, tempHp: 2.5 }).success).toBe(false);
  });
});
