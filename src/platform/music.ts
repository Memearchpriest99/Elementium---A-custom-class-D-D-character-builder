import { convertFileSrc, invoke } from '@tauri-apps/api/core';

/** Absolute paths of the background-music files (Rust command `list_music`). */
export const listMusic = (): Promise<string[]> => invoke<string[]>('list_music');

/** Turns a file path into a URL the webview can play through the asset protocol. */
export const musicSrc = (path: string): string => convertFileSrc(path);
