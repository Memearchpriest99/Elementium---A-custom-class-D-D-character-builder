// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { PDFDict, PDFDocument, PDFName, StandardFonts, type PDFPage } from 'pdf-lib';
import { describe, expect, it } from 'vitest';
import { loadGameData } from '../data';
import { buildTree } from '../core/buildTree';
import { newCharacter } from '../core/character/character';
import { buildCharacterPdf } from './pdf';
import { backstoryFits, BACKSTORY_BOX, continuedNote, wrapParagraphs } from './backstory';

(SVGElement.prototype as unknown as { getBBox: () => object }).getBBox = () => ({
  x: 0,
  y: 0,
  width: 60,
  height: 12,
});

const D = loadGameData();
const T = buildTree();
const template = new Uint8Array(readFileSync('src/assets/dnd5e-character-sheet.pdf'));
const base = newCharacter({ name: 'Aria', level: 3, calling: 'master', el1: 'fire' });
const SHORT = 'Born in a salt-miners village, she learned to bend fire to keep the lamps lit.';
const LONG = Array.from(
  { length: 40 },
  (_, i) => `Paragraph ${i}: ${'a long winding tale of exile and return '.repeat(6)}`,
).join('\n');

describe('backstory fit decision', () => {
  it('fits a short text and an empty one, not a long one', async () => {
    const doc = await PDFDocument.create();
    const font = await doc.embedFont(StandardFonts.Helvetica);
    expect(backstoryFits(SHORT, font)).toBe(true);
    expect(backstoryFits('', font)).toBe(true);
    expect(backstoryFits(LONG, font)).toBe(false);
  });
  it('wraps to the width and keeps blank lines between paragraphs', async () => {
    const doc = await PDFDocument.create();
    const font = await doc.embedFont(StandardFonts.Helvetica);
    const lines = wrapParagraphs('one two\n\nthree', font, 8, BACKSTORY_BOX.width);
    expect(lines).toEqual(['one two', '', 'three']);
    const wrapped = wrapParagraphs(SHORT, font, 8, 60);
    expect(wrapped.length).toBeGreaterThan(3);
    for (const l of wrapped) expect(font.widthOfTextAtSize(l, 8)).toBeLessThanOrEqual(60);
  });
  it('names the page in the box note', () => {
    expect(continuedNote(3)).toBe('Backstory continued on page 3.');
  });
});

/** The BaseFont names used by a page, to tell the added Times backstory page from the sheet's own pages. */
function fontsOf(page: PDFPage): string[] {
  const fonts = page.node.Resources()?.lookup(PDFName.of('Font'), PDFDict);
  return (fonts?.keys() ?? []).map((k) =>
    fonts!.lookup(k, PDFDict).lookup(PDFName.of('BaseFont'), PDFName).decodeText(),
  );
}

describe('PDF backstory', () => {
  const pages = async (backstory: string) => {
    const { bytes } = await buildCharacterPdf(T, newCharacter({ ...base, backstory }), D, template);
    const out = await PDFDocument.load(bytes);
    return { n: out.getPageCount(), box: out.getForm().getTextField('Backstory').getText() ?? '' };
  };
  it('puts a short backstory in the sheet box and adds no page', async () => {
    const none = await pages('');
    const short = await pages(SHORT);
    expect(short.box).toBe(SHORT);
    expect(short.n).toBe(none.n);
    expect(none.box).toBe('');
  }, 60000);
  it('moves a long backstory to an extra page and points the box at it', async () => {
    const none = await pages('');
    const long = await pages(LONG);
    expect(long.n).toBeGreaterThan(none.n);
    expect(long.box).toMatch(/^Backstory continued on page \d+\.$/);
    const page = Number(/page (\d+)/.exec(long.box)![1]);
    expect(page).toBe(3); // right after the two sheet pages (no spell list for this character)
  }, 60000);
  it('names the page that really holds the backstory whatever the sheet page count is', async () => {
    // a racial spell keeps the third (spell) sheet page, so the backstory page moves from 3 to 4
    const cases: [Parameters<typeof newCharacter>[0], number][] = [
      [{}, 3],
      [{ raceId: 'tiefling--phb', racePicks: [], raceFeats: [] }, 4],
    ];
    for (const [over, expected] of cases) {
      const { bytes } = await buildCharacterPdf(
        T,
        newCharacter({ ...base, ...over, backstory: LONG }),
        D,
        template,
      );
      const out = await PDFDocument.load(bytes);
      const page = Number(
        /page (\d+)/.exec(out.getForm().getTextField('Backstory').getText()!)![1],
      );
      expect(page).toBe(expected);
      expect(fontsOf(out.getPage(page - 1)).join()).toContain('Times');
      expect(fontsOf(out.getPage(page - 2)).join()).not.toContain('Times');
    }
  }, 120000);
});
