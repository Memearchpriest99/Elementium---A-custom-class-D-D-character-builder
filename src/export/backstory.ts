import { PDFDocument, StandardFonts, rgb, type PDFFont } from 'pdf-lib';
import { toWinAnsi } from './sheetFields';

/** The sheet's "Backstory" field (page 2) in points, and the type set in it. */
export const BACKSTORY_BOX = { width: 164 - 8, height: 370 - 8, fontSize: 8, lineHeight: 9.6 };

/** Wraps text to `width` points; each source line is a paragraph, and blank lines stay blank. */
export function wrapParagraphs(
  text: string,
  font: Pick<PDFFont, 'widthOfTextAtSize'>,
  size: number,
  width: number,
): string[] {
  const out: string[] = [];
  for (const para of text.split(/\r?\n/)) {
    let line = '';
    for (const word of para.split(/\s+/).filter(Boolean)) {
      const next = line ? `${line} ${word}` : word;
      if (line && font.widthOfTextAtSize(next, size) > width) {
        out.push(line);
        line = word;
      } else line = next;
    }
    out.push(line);
  }
  return out;
}

/** True when the backstory fits the sheet's box (an empty one always does). */
export function backstoryFits(text: string, font: Pick<PDFFont, 'widthOfTextAtSize'>): boolean {
  const { width, height, fontSize, lineHeight } = BACKSTORY_BOX;
  if (!text.trim()) return true;
  return wrapParagraphs(toWinAnsi(text), font, fontSize, width).length * lineHeight <= height;
}

/** What the sheet box says when the backstory moved to an added page. */
export const continuedNote = (page: number) => `Backstory continued on page ${page}.`;

const PAGE = { w: 612, h: 792, margin: 60 };

/** Appends the print-theme backstory page(s) (black on white) to `doc`; returns how many pages were added. */
export async function addBackstoryPages(
  doc: PDFDocument,
  name: string,
  text: string,
): Promise<number> {
  const body = await doc.embedFont(StandardFonts.TimesRoman);
  const head = await doc.embedFont(StandardFonts.TimesRomanBold);
  const size = 11,
    lead = 15,
    textW = PAGE.w - 2 * PAGE.margin;
  const lines = wrapParagraphs(toWinAnsi(text), body, size, textW);
  const titleH = 40;
  let added = 0,
    i = 0;
  while (i < lines.length) {
    const page = doc.addPage([PAGE.w, PAGE.h]);
    added++;
    let y = PAGE.h - PAGE.margin;
    page.drawText(
      toWinAnsi(`Backstory - ${name.trim() || 'Unnamed'}${added > 1 ? ` (page ${added})` : ''}`),
      {
        x: PAGE.margin,
        y: y - 14,
        size: 16,
        font: head,
        color: rgb(0, 0, 0),
      },
    );
    page.drawLine({
      start: { x: PAGE.margin, y: y - 24 },
      end: { x: PAGE.w - PAGE.margin, y: y - 24 },
      thickness: 0.8,
      color: rgb(0, 0, 0),
    });
    y -= titleH + 12;
    for (; i < lines.length && y >= PAGE.margin; i++, y -= lead)
      if (lines[i])
        page.drawText(lines[i]!, { x: PAGE.margin, y, size, font: body, color: rgb(0, 0, 0) });
  }
  return added;
}
