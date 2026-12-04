import { describe, expect, it } from 'vitest';
import { newCharacter } from '../core/character/character';
import { persist } from './autosave';

/** A Storage double: a Map, optionally failing every write the way a full localStorage does. */
function storage(fail?: 'quota' | 'blocked' | 'corrupt'): Storage {
  const m = new Map<string, string>();
  return {
    get length() {
      return m.size;
    },
    clear: () => m.clear(),
    key: (i) => [...m.keys()][i] ?? null,
    removeItem: (k) => void m.delete(k),
    getItem: (k) => (fail === 'corrupt' ? '{' : (m.get(k) ?? null)),
    setItem: (k, v) => {
      if (fail === 'quota') throw new DOMException('full', 'QuotaExceededError');
      if (fail === 'blocked') throw new Error('SecurityError');
      m.set(k, v);
    },
  };
}

describe('autosave (persist)', () => {
  it('returns null when the character is saved and reads back', () => {
    expect(persist(newCharacter(), storage())).toBeNull();
  });
  it('reports a full storage', () => {
    expect(persist(newCharacter(), storage('quota'))).toBe('storage is full');
  });
  it('reports blocked storage', () => {
    expect(persist(newCharacter(), storage('blocked'))).toMatch(/storage is unavailable/);
  });
  it('reports a save that does not read back', () => {
    expect(persist(newCharacter(), storage('corrupt'))).toBe('the saved copy did not read back');
  });
});
