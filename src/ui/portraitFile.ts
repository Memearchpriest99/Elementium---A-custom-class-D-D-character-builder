// Saving a portrait: the picture always goes into the character's portrait field; when the character has a JSON file,
// the same picture is written as name.png beside it. No file yet: ask to save first, then continue.
import { dataUrlBytes, pngBeside } from '../platform/characterPath';

export interface PortraitDeps {
  /** The remembered JSON path, or null while the character has no file. */
  getPath: () => string | null;
  /** Asks the user to save the character first; true when they agreed. */
  askSaveFirst: () => Promise<boolean>;
  /** Runs the normal Save; true when a file was written (and the path is now remembered). */
  saveCharacter: () => Promise<boolean>;
  writeBytes: (path: string, bytes: Uint8Array) => Promise<void>;
  setPortrait: (dataUrl: string) => void;
}

export const SAVE_FIRST_MESSAGE =
  'Save the character first so the portrait can be saved as a PNG next to the file?';

/** Returns the PNG path written, or null when only the portrait field was set. */
export async function savePortrait(dataUrl: string, d: PortraitDeps): Promise<string | null> {
  d.setPortrait(dataUrl);
  const bytes = dataUrlBytes(dataUrl);
  if (!bytes) return null;
  if (!d.getPath()) {
    if (!(await d.askSaveFirst()) || !(await d.saveCharacter())) return null;
  }
  const json = d.getPath();
  if (!json) return null;
  const png = pngBeside(json);
  await d.writeBytes(png, bytes);
  return png;
}
