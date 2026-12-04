/** Native file access and window control (Tauri dialog, fs and window APIs). */
import { getCurrentWindow } from '@tauri-apps/api/window';
import { open, save } from '@tauri-apps/plugin-dialog';
import { readTextFile, writeFile } from '@tauri-apps/plugin-fs';

export interface FileKind {
  name: string;
  extensions: string[];
}
export const JSON_FILE: FileKind = { name: 'Elementium character', extensions: ['json'] };
export const SVG_FILE: FileKind = { name: 'SVG image', extensions: ['svg'] };
export const PDF_FILE: FileKind = { name: 'PDF document', extensions: ['pdf'] };

/** Returns false if the user cancelled. */
export async function saveFile(
  defaultName: string,
  data: string | Uint8Array,
  kind: FileKind,
): Promise<boolean> {
  const path = await save({
    defaultPath: defaultName,
    filters: [{ name: kind.name, extensions: kind.extensions }],
  });
  if (!path) return false;
  await writeFile(path, typeof data === 'string' ? new TextEncoder().encode(data) : data);
  return true;
}

/** Opens a text file; resolves null if cancelled. */
export async function openTextFile(kind: FileKind): Promise<string | null> {
  const path = await open({
    multiple: false,
    filters: [{ name: kind.name, extensions: kind.extensions }],
  });
  if (!path || Array.isArray(path)) return null;
  return readTextFile(path);
}

export async function toggleFullscreen(): Promise<void> {
  const w = getCurrentWindow();
  await w.setFullscreen(!(await w.isFullscreen()));
}

/**
 * Closes the app without asking again (the close-requested event is skipped).
 * Needs the `core:window:allow-destroy` permission in src-tauri/capabilities.
 */
export async function quitApp(): Promise<void> {
  await getCurrentWindow().destroy();
}

/**
 * Calls `onRequest` instead of closing when the user closes the window (title bar, Alt+F4).
 * Best effort: resolves to a no-op when the window API is not available (e.g. plain `pnpm dev`).
 */
export async function interceptWindowClose(onRequest: () => void): Promise<() => void> {
  try {
    const unlisten = await getCurrentWindow().onCloseRequested((event) => {
      event.preventDefault();
      onRequest();
    });
    return unlisten;
  } catch {
    return () => {};
  }
}
