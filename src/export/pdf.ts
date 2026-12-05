import { jsPDF } from 'jspdf';
import { PDFArray, PDFDict, PDFDocument, PDFName, StandardFonts, type PDFRef } from 'pdf-lib';
import { svg2pdf } from 'svg2pdf.js';
import { EL_NAME } from '../core/config';
import { nodeNumbers, type Tree } from '../core/buildTree';
import { capitalise } from '../core/character/callingText';
import type { Character } from '../core/character/character';
import { implementationFor } from '../core/character/calling';
import { computeDerived, type GameData } from '../core/character/derived';
import {
  ADVANCED_BENDER_LEVEL,
  callingEntries,
  EXPERT_BENDER_LEVEL,
  variantsFor,
} from '../core/character/features';
import { damageTypesFor } from '../core/character/callingAffinity';
import { canCastSpells } from '../core/character/spellcasting';
import { addBackstoryPages, backstoryFits, continuedNote } from './backstory';
import { renderPrintSvg } from './printSvg';
import { BODY_FONT, registerPrintFonts, TITLE_FONT } from './printFonts';
import { sheetValues, toWinAnsi } from './sheetFields';

/** The bolt damage line: "(choose one)" only while there is a choice to make (more than one type). */
export const boltDamageLine = (element: string, types: readonly string[]): string =>
  `${element} - bolt damage${types.length > 1 ? ' (choose one)' : ''}: ${types.join(', ')}`;

/** Text blocks for the Elementium reference pages: the class rules the character actually uses. */
export function referenceBlocks(
  c: Character,
  d: GameData,
  T?: Tree,
): { heading?: boolean; text: string }[] {
  const b = d.cls.elementBending,
    x = computeDerived(c, d);
  const B: { heading?: boolean; text: string }[] = [
    { heading: true, text: `Elementium reference - ${c.name.trim() || 'Unnamed'}` },
    { heading: true, text: 'Elemental Bending' },
    { text: `${capitalise(b.bend.replace(/^Bend: /, 'Bend: '))}` },
    { text: capitalise(b.bolt) },
    { text: b.elementChoice },
    { text: `Limits on Bend: ${b.guardrails.join(' ')}` },
    { heading: true, text: 'Your elements' },
    ...implementationFor(c.calling)
      .primaryElements(c)
      .flatMap((e) => {
        const el = b.elements[e]!;
        const types = damageTypesFor(d, [e]).map(capitalise);
        return [
          {
            text: boltDamageLine(EL_NAME[e], types),
          },
          { text: `   Additional effect on a hit: ${el.effect}` },
          { text: `   Minor bending: ${el.utilities.join('; ')}` },
          ...(c.level >= EXPERT_BENDER_LEVEL && el.advancedUtilities.length
            ? [
                {
                  text: `   Advanced bending (level ${EXPERT_BENDER_LEVEL}): ${el.advancedUtilities.join('; ')}`,
                },
              ]
            : []),
        ];
      }),
    { heading: true, text: 'Chi' },
    { text: d.cls.chi.text },
    {
      text: `Your maximum: ${x.chi.max} chi points. Short rest (once per day): up to ${x.chi.shortRestFloor}.`,
    },
  ];
  if (c.level >= 2) {
    B.push(
      { heading: true, text: 'Chakra' },
      { text: d.cls.features.find((f) => f.name === 'Chakra')!.text },
      { text: `You have ${x.chakra} chakra points to spend on the skill tree (previous page).` },
      { heading: true, text: 'Elemental Ward' },
      { text: d.cls.elementalWard.text.replace(/^Elemental Ward: w/, 'W') },
      {
        text: `Your reduction: ${d.cls.elementalWard.die} + ${x.ward!.flat}, or ${d.cls.elementalWard.die} + ${x.ward!.matchFlat} against ${x.ward!.wardTypes.join(', ')}.`,
      },
    );
  }
  for (const f of d.cls.features.filter(
    (f) => f.level >= ADVANCED_BENDER_LEVEL && f.level <= c.level,
  )) {
    B.push({ heading: true, text: `${f.name} (level ${f.level})` }, { text: f.text });
  }
  for (const e of callingEntries(c, d))
    B.push({ heading: true, text: e.heading }, { text: e.text });
  if (T) {
    const num = nodeNumbers(T);
    const taken = c.taken
      .filter((id) => d.abilities[id] && id !== 'start')
      .sort((a, b) => (num.get(a) ?? 0) - (num.get(b) ?? 0));
    if (taken.length) {
      B.push({
        heading: true,
        text: `Skill tree: your ${taken.length} stars (numbers match the printed tree)`,
      });
      for (const id of taken) {
        const a = d.abilities[id]!;
        const cost = a.kind === 'ability' ? ` - ${a.action}, ${a.cost} chi` : '';
        B.push({ text: `#${num.get(id)} ${a.name}${cost}: ${a.text}` });
        for (const v of variantsFor(c, a))
          B.push({ text: `   ${capitalise(v.element)}: ${v.text}` });
      }
    }
  }
  if (x.immunities.length)
    B.push({ text: `Your immunity (One with the Element): ${x.immunities.join(', ')}.` });
  if (x.resistances.length)
    B.push({
      text: x.immunities.length
        ? `Your resistances (One with the Element): ${x.resistances.join(', ')}.`
        : `Your Elemental Resistance: ${x.resistances.join(', ')}.`,
    });
  return B;
}

/** Where one line of a block lands: the reference page (0 = the first one after the tree) and the baseline. */
export interface RefLine {
  page: number;
  y: number;
}

const TOP = 54,
  BOTTOM_MARGIN = 48;
const LINE = (heading?: boolean) => (heading ? 17 : 13);
const BEFORE = (heading?: boolean) => (heading ? 8 : 0);
const AFTER = (heading?: boolean) => (heading ? 0 : 3);

/**
 * Lays text blocks (a heading or a paragraph of `lines` wrapped lines) onto pages so that no paragraph is cut between pages: a block that
 * does not fit in what is left of the page moves whole to the next page, and a heading always travels with the start of the block after it
 * (all of it, or its first two lines when that block is longer than a page). Only a block taller than a whole page is split, line by line.
 */
export function layoutBlocks(
  blocks: { heading?: boolean; lines: number }[],
  pageH: number,
): RefLine[][] {
  const bottom = pageH - BOTTOM_MARGIN;
  const lastBaseline = (y: number, b: { heading?: boolean }, n: number) =>
    y + BEFORE(b.heading) + (n - 1) * LINE(b.heading);
  const fits = (y: number, b: { heading?: boolean }, n: number) => lastBaseline(y, b, n) <= bottom;
  const fitsPage = (b: { heading?: boolean; lines: number }) => fits(TOP, b, b.lines);
  let page = 0,
    y = TOP;
  return blocks.map((b, i) => {
    const next = blocks[i + 1];
    if (y > TOP) {
      let move: boolean;
      if (b.heading) {
        const after = y + BEFORE(b.heading) + b.lines * LINE(b.heading) + AFTER(b.heading);
        const keep =
          next && !next.heading ? (fitsPage(next) ? next.lines : Math.min(2, next.lines)) : 0;
        move = !fits(y, b, b.lines) || (keep > 0 && !fits(after, next!, keep));
      } else move = !fits(y, b, b.lines) && fitsPage(b);
      if (move) {
        page++;
        y = TOP;
      }
    }
    y += BEFORE(b.heading);
    const lines: RefLine[] = [];
    for (let k = 0; k < b.lines; k++) {
      if (y > bottom) {
        page++;
        y = TOP;
      }
      lines.push({ page, y });
      y += LINE(b.heading);
    }
    y += AFTER(b.heading);
    return lines;
  });
}

/** US Letter PDF with the print-theme skill tree (page 1) followed by the class reference pages. */
export async function buildReferencePdf(T: Tree, c: Character, d: GameData): Promise<Uint8Array> {
  const doc = new jsPDF({ unit: 'pt', format: 'letter', orientation: 'portrait' });
  registerPrintFonts(doc);
  const W = doc.internal.pageSize.getWidth(),
    H = doc.internal.pageSize.getHeight();
  const svg = new DOMParser().parseFromString(
    renderPrintSvg(T, c),
    'image/svg+xml',
  ).documentElement;
  const margin = 24,
    w = W - 2 * margin,
    h = Math.min(H - 2 * margin, (w * 940) / 900);
  await svg2pdf(svg as unknown as SVGElement, doc, { x: margin, y: margin, width: w, height: h });

  doc.addPage();
  const blocks = referenceBlocks(c, d, T);
  const wrapped = blocks.map((block) => {
    doc
      .setFont(block.heading ? TITLE_FONT : BODY_FONT, 'normal')
      .setFontSize(block.heading ? 14 : 10.5);
    return doc.splitTextToSize(toWinAnsi(block.text), W - 2 * 48) as string[];
  });
  const plan = layoutBlocks(
    blocks.map((block, i) => ({ heading: block.heading, lines: wrapped[i]!.length })),
    H,
  );
  let page = 0;
  blocks.forEach((block, i) => {
    doc
      .setFont(block.heading ? TITLE_FONT : BODY_FONT, 'normal')
      .setFontSize(block.heading ? 14 : 10.5);
    wrapped[i]!.forEach((part, k) => {
      const at = plan[i]![k]!;
      while (page < at.page) {
        doc.addPage();
        page++;
      }
      doc.text(part, 48, at.y);
    });
  });
  return new Uint8Array(doc.output('arraybuffer'));
}

/**
 * Removes the form fields whose widget sits on `pageRef` from the AcroForm field tree (a parent field goes when all its kids do). pdf-lib's own
 * `form.removeField` throws on this template when saving, and a removed page would otherwise leave its fields orphaned in the form.
 */
function dropFieldsOnPage(doc: PDFDocument, fields: PDFArray, pageRef: PDFRef) {
  for (let i = fields.size() - 1; i >= 0; i--) {
    const field = doc.context.lookup(fields.get(i), PDFDict);
    const kids = field.lookup(PDFName.of('Kids'));
    if (kids instanceof PDFArray) {
      dropFieldsOnPage(doc, kids, pageRef);
      if (kids.size() === 0) fields.remove(i);
    } else if (field.get(PDFName.of('P')) === pageRef) fields.remove(i);
  }
}

/** Index of the spell list in the official sheet template (page 3 of 3). */
const SPELL_PAGE = 2;

const FONT_SIZE: Record<string, number> = {
  'Features and Traits': 9,
  ProficienciesLang: 9,
  AttacksSpellcasting: 8.5,
  Equipment: 8.5,
  'Feat+Traits': 9,
  'Wpn Name': 8,
  'Wpn Name 2': 8,
  'Wpn1 Damage': 8,
  'Wpn2 Damage ': 8,
};

/**
 * Fills the official 2014 character sheet (an editable AcroForm: every field stays editable in any PDF
 * reader) with the character, and appends the skill tree and the Elementium reference pages.
 * `missing` lists any field names the template did not contain (should always be empty).
 */
export async function buildCharacterPdf(
  T: Tree,
  c: Character,
  d: GameData,
  template: Uint8Array,
): Promise<{ bytes: Uint8Array; missing: string[] }> {
  const sheet = await PDFDocument.load(template);
  const form = sheet.getForm();
  const { text, checks } = sheetValues(c, d);
  const missing: string[] = [];
  for (const [name, value] of Object.entries(text)) {
    try {
      const field = form.getTextField(name);
      // the sheet's big text boxes auto-size far too large for this much text, and the weapon boxes clip
      // these fields carry no /DA of their own, so write one (setFontSize would throw)
      if (FONT_SIZE[name])
        field.acroField.setDefaultAppearance(`/Helvetica ${FONT_SIZE[name]} Tf 0 g`);
      field.setText(value);
    } catch {
      missing.push(name);
    }
  }
  for (const name of checks) {
    try {
      form.getCheckBox(name).check();
    } catch {
      missing.push(name);
    }
  }
  // the official sheet's last page is the spell list: a character with no spell of its own gets no spell page (its fields go with it)
  if (!canCastSpells(c, d) && sheet.getPageCount() > SPELL_PAGE) {
    const page = sheet.getPage(SPELL_PAGE);
    dropFieldsOnPage(sheet, form.acroForm.dict.lookup(PDFName.of('Fields'), PDFArray), page.ref);
    sheet.removePage(SPELL_PAGE);
  }
  // the backstory goes in the sheet's box when it fits; otherwise it moves to an added page right after the sheet and the box points to it
  const backstory = c.backstory.trim();
  const backstoryField = form.getTextField('Backstory');
  backstoryField.enableMultiline();
  backstoryField.acroField.setDefaultAppearance('/Helvetica 8 Tf 0 g');
  const sheetPages = sheet.getPageCount();
  if (backstoryFits(backstory, await sheet.embedFont(StandardFonts.Helvetica))) {
    backstoryField.setText(toWinAnsi(backstory));
  } else {
    backstoryField.setText(continuedNote(sheetPages + 1));
    await addBackstoryPages(sheet, c.name, backstory);
  }
  sheet.setTitle(`${c.name.trim() || 'Elementium'} - character sheet`);
  sheet.setSubject('Elementium character (D&D 5e, 2014 rules)');

  const ref = await PDFDocument.load(await buildReferencePdf(T, c, d));
  for (const page of await sheet.copyPages(ref, ref.getPageIndices())) sheet.addPage(page);
  return { bytes: await sheet.save(), missing };
}
