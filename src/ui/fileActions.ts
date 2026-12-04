// The file actions every screen shares (burger menu, review step, play screen): save, load and the two exports.
// The PDF stack (jspdf, svg2pdf.js, pdf-lib) is loaded on demand when the user exports.
import sheetTemplateUrl from '../assets/dnd5e-character-sheet.pdf?url';
import { renderPrintSvg } from '../export/printSvg';
import { JSON_FILE, PDF_FILE, SVG_FILE, openTextFile, saveFile } from '../platform/files';
import { DATA, TREE, useStore } from '../state/store';
import { loadWithConfirm } from './builder/loadFile';

/** The file name stem: the character's name, or "elementium". */
function baseName(): string {
  return (useStore.getState().character.name.trim() || 'elementium').replace(/[^\w-]+/g, '_');
}

/** Saves the character as JSON; false if the user cancelled the save dialog. */
export async function saveCharacterFile(): Promise<boolean> {
  const st = useStore.getState();
  const ok = await saveFile(`${baseName()}.json`, st.exportJson(), JSON_FILE);
  if (ok) st.markSaved();
  return ok;
}

/** Opens a character file into the store; true when it loaded. Leaving the current character is asked before. */
export async function loadCharacterFile(): Promise<boolean> {
  let loaded = false;
  const r = await loadWithConfirm({
    current: useStore.getState().character,
    open: () => openTextFile(JSON_FILE),
    // leaving the current character was already answered by leaveThen
    confirm: () => true,
    importJson: (text) => {
      loaded = useStore.getState().importJson(text);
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
