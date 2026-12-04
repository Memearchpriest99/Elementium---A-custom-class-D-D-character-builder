import type { Character } from '../core/character/character';

export const SAVE_KEY = 'elementium.character.v2';
/** The prototype's save key, read once as a fallback (see store.ts restore). */
export const LEGACY_KEY = 'elementium.character';

/**
 * Autosaves the character to localStorage and reads it back. Returns null on success, or a short reason
 * (storage full or blocked, or the saved copy does not read back as the same character).
 */
export function persist(c: Character, storage: Storage = localStorage): string | null {
  try {
    const text = JSON.stringify({ ...c, savedAt: new Date().toISOString() });
    storage.setItem(SAVE_KEY, text);
    if (storage.getItem(SAVE_KEY) !== text) return 'the saved copy did not read back';
    return null;
  } catch (e) {
    const name = (e as { name?: string } | null)?.name;
    return name === 'QuotaExceededError'
      ? 'storage is full'
      : `storage is unavailable (${String(e)})`;
  }
}
