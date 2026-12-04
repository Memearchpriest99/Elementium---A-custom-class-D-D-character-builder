/** Native file access and window control (Tauri dialog, fs and window APIs). */
import { getCurrentWindow } from '@tauri-apps/api/window';
import { ask, open, save } from '@tauri-apps/plugin-dialog';
import { readFile, readTextFile, writeFile } from '@tauri-apps/plugin-fs';

export interface FileKind {
  name: string;
  extensions: string[];
}
export const JSON_FILE: FileKind = { name: 'Elementium character', extensions: ['json'] };
export const SVG_FILE: FileKind = { name: 'SVG image', extensions: ['svg'] };
export const PDF_FILE: FileKind = { name: 'PDF document', extensions: ['pdf'] };

/** Saves through the dialog; resolves the chosen path, or null if the user cancelled. */
export async function saveFilePath(
  defaultName: string,
  data: string | Uint8Array,
  kind: FileKind,
): Promise<string | null> {
  const path = await save({
    defaultPath: defaultName,
    filters: [{ name: kind.name, extensions: kind.extensions }],
  });
  if (!path) return null;
  await writeFile(path, typeof data === 'string' ? new TextEncoder().encode(data) : data);
  return path;
}

/** Returns false if the user cancelled. */
export async function saveFile(
  defaultName: string,
  data: string | Uint8Array,
  kind: FileKind,
): Promise<boolean> {
  return (await saveFilePath(defaultName, data, kind)) !== null;
}

/** Writes bytes to a known path (no dialog). */
export async function writeBytes(path: string, bytes: Uint8Array): Promise<void> {
  await writeFile(path, bytes);
}

/** Reads a file's bytes (the generated portrait in the app data folder). */
export async function readBytes(path: string): Promise<Uint8Array> {
  return readFile(path);
}

/** Asks a yes/no question with the native dialog. */
export async function askYesNo(message: string): Promise<boolean> {
  return ask(message, { title: 'Elementium', kind: 'info' });
}

/** Opens a text file; resolves its path and text, or null if cancelled. */
export async function openTextFilePath(
  kind: FileKind,
): Promise<{ path: string; text: string } | null> {
  const path = await open({
    multiple: false,
    filters: [{ name: kind.name, extensions: kind.extensions }],
  });
  if (!path || Array.isArray(path)) return null;
  return { path, text: await readTextFile(path) };
}

/** Opens a text file; resolves null if cancelled. */
export async function openTextFile(kind: FileKind): Promise<string | null> {
  return (await openTextFilePath(kind))?.text ?? null;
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
