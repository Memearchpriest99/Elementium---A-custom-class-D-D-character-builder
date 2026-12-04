import { CharacterSchema, newCharacter, type Character } from '../../core/character/character';

export const LOAD_CONFIRM_MESSAGE =
  'Load this file? The current character will be replaced; unsaved changes are lost.';

const normal = (c: Character) => JSON.stringify(CharacterSchema.parse(c));

/** True when the character equals a fresh one, so replacing it loses nothing. */
export const isPristine = (current: Character): boolean =>
  normal(current) === normal(newCharacter());

export interface LoadDeps {
  current: Character;
  /** Opens the file dialog; null when cancelled. */
  open: () => Promise<string | null | undefined>;
  confirm: (message: string) => boolean;
  importJson: (text: string) => unknown;
}

/** Pick the file first, ask only afterwards (and only if something could be lost). */
export async function loadWithConfirm(d: LoadDeps): Promise<'cancelled' | 'declined' | 'loaded'> {
  const text = await d.open();
  if (!text) return 'cancelled';
  if (!isPristine(d.current) && !d.confirm(LOAD_CONFIRM_MESSAGE)) return 'declined';
  d.importJson(text);
  return 'loaded';
}
