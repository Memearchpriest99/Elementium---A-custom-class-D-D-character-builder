// OPEN print fonts for the public copy (Nodesto CC BY-SA 4.0, Alegreya OFL). publish-public copies this over printFonts.ts.
import type { jsPDF } from 'jspdf';
import titleTtf from '../assets/fonts/open/NodestoCapsCondensed-Bold.ttf?inline';
import bodyTtf from '../assets/fonts/open/Alegreya-Regular.ttf?inline';
import bodyBoldTtf from '../assets/fonts/open/Alegreya-Bold.ttf?inline';

/** Family names used in the print SVG and the PDF reference pages. */
export const TITLE_FONT = 'Nodesto Caps Condensed';
export const BODY_FONT = 'Alegreya';

const b64 = (dataUri: string) => dataUri.slice(dataUri.indexOf(',') + 1);

/** Registers the print fonts with jsPDF (TrueType only), so svg2pdf and doc.setFont can embed them. */
export function registerPrintFonts(doc: jsPDF): void {
  const add = (file: string, data: string, name: string, style: string) => {
    doc.addFileToVFS(file, b64(data));
    doc.addFont(file, name, style);
  };
  add('title.ttf', titleTtf, TITLE_FONT, 'normal');
  add('title.ttf', titleTtf, TITLE_FONT, 'bold'); // one weight on disk: bold maps to it, nothing is faked
  add('alegreya.ttf', bodyTtf, BODY_FONT, 'normal');
  add('alegreya-bold.ttf', bodyBoldTtf, BODY_FONT, 'bold');
}
