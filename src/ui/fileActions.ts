// The file actions every screen shares (burger menu, review step, play screen): save, load and the two exports.
// The PDF stack (jspdf, svg2pdf.js, pdf-lib) is loaded on demand when the user exports.
import sheetTemplateUrl from '../assets/dnd5e-character-sheet.pdf?url';
import { renderPrintSvg } from '../export/printSvg';
import {
  JSON_FILE,
  PDF_FILE,
  SVG_FILE,
  askYesNo,
  openTextFilePath,
  saveFile,
  saveFilePath,
  writeBytes,
} from '../platform/files';
import { DATA, TREE, useStore } from '../state/store';
import { loadWithConfirm } from './builder/loadFile';
import { SAVE_FIRST_MESSAGE, savePortrait } from './portraitFile';

/** The file name stem: the character's name, or "elementium". */
function baseName(): string {
  return (useStore.getState().character.name.trim() || 'elementium').replace(/[^\w-]+/g, '_');
}

/** Saves the character as JSON; false if the user cancelled the save dialog. */
export async function saveCharacterFile(): Promise<boolean> {
  const st = useStore.getState();
  const path = await saveFilePath(`${baseName()}.json`, st.exportJson(), JSON_FILE);
  if (!path) return false;
  st.markSaved();
  st.setFilePath(path);
  return true;
}

/** Opens a character file into the store; true when it loaded. Leaving the current character is asked before. */
export async function loadCharacterFile(): Promise<boolean> {
  let loaded = false;
  let path: string | null = null;
  const r = await loadWithConfirm({
    current: useStore.getState().character,
    open: async () => {
      const f = await openTextFilePath(JSON_FILE);
      path = f?.path ?? null;
      return f?.text ?? null;
    },
    // leaving the current character was already answered by leaveThen
    confirm: () => true,
    importJson: (text) => {
      loaded = useStore.getState().importJson(text);
      if (loaded) useStore.getState().setFilePath(path);
      return loaded;
    },
  });
  return r === 'loaded' && loaded;
}

/** Saves the print-theme tree as SVG. */
export async function exportCharacterSvg(): Promise<void> {
  await saveFile(
    `${baseName()}-tree.svg`,
    renderPrintSvg(TREE, useStore.getState().character),
    SVG_FILE,
  );
}

/** Saves the official 2014 sheet (filled in, still editable) with the tree appended. Failures go to the status line. */
export async function exportCharacterPdf(): Promise<void> {
  const st = useStore.getState();
  try {
    const template = new Uint8Array(await (await fetch(sheetTemplateUrl)).arrayBuffer());
    const { buildCharacterPdf } = await import('../export/pdf');
    const { bytes, missing } = await buildCharacterPdf(TREE, st.character, DATA, template);
    if (missing.length) st.notify(`Sheet fields not found: ${missing.join(', ')}`);
    await saveFile(`${baseName()}.pdf`, bytes, PDF_FILE);
  } catch (e) {
    st.notify(`PDF export failed: ${String(e)}`);
  }
}

/**
 * Uses a portrait picture: stores it in the character's portrait field and writes name.png beside the character's JSON
 * file (asking to save the character first when it has none). Resolves the PNG path, or null when none was written.
 */
export async function usePortrait(dataUrl: string): Promise<string | null> {
  const st = useStore.getState();
  try {
    return await savePortrait(dataUrl, {
      getPath: () => useStore.getState().filePath,
      askSaveFirst: () => askYesNo(SAVE_FIRST_MESSAGE),
      saveCharacter: saveCharacterFile,
      writeBytes,
      setPortrait: (portrait) => st.update((c) => ({ ...c, portrait })),
    });
  } catch (e) {
    st.notify(`Portrait PNG could not be saved: ${String(e)}`);
    return null;
  }
}
