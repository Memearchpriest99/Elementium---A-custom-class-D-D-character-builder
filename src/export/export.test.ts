// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { PDFDocument } from 'pdf-lib';
import { describe, expect, it } from 'vitest';
import { loadGameData } from '../data';
import { buildTree } from '../core/buildTree';
import { newCharacter } from '../core/character/character';
import { weaverMixes } from '../core/character/callingWeaver';
import {
  boltDamageLine,
  buildCharacterPdf,
  buildReferencePdf,
  layoutBlocks,
  referenceBlocks,
} from './pdf';
import { characterWithChoiceNodes } from '../testing/fixtures';
import { nodeChoiceOptions, nodePickSummaries } from '../core/character/nodeChoices';
import { STUDENT_NODE, TOOL_MASTERY_NODE } from '../core/character/skills';
import { renderPrintSvg } from './printSvg';
import { sheetValues, toWinAnsi } from './sheetFields';

// jsdom has no layout engine; svg2pdf only needs a plausible text box
(SVGElement.prototype as unknown as { getBBox: () => object }).getBBox = () => ({
  x: 0,
  y: 0,
  width: 60,
  height: 12,
});

const D = loadGameData();
const T = buildTree();
const template = new Uint8Array(readFileSync('src/assets/dnd5e-character-sheet.pdf'));
const c = newCharacter({
  name: 'Aria',
  level: 5,
  calling: 'weaver',
  el1: 'fire',
  el2: 'earth',
  mainElement: 'fire',
  raceId: 'human-variant--phb',
  racePicks: ['cha', 'con'],
  raceSkills: ['stealth'],
  raceFeats: [{ featId: 'resilient--phb', abilityPicks: ['dex'] }],
  baseScores: { str: 8, dex: 14, con: 14, int: 8, wis: 10, cha: 15 },
  backgroundId: 'acolyte--phb',
  classSkills: ['persuasion', 'athletics'],
  saveChoice: 'int',
  equipment: [0, 1, 0, 1],
  taken: ['start', 'inner-r1-00', 'inner-r2-00'],
});

describe('print SVG', () => {
  it('is well-formed, black on white, and marks taken nodes', () => {
    const svg = renderPrintSvg(T, c);
    const doc = new DOMParser().parseFromString(svg, 'image/svg+xml');
    expect(doc.getElementsByTagName('parsererror')).toHaveLength(0);
    expect(svg).not.toMatch(/var\(--|filter=|gradient/i);
    expect(svg.match(/fill="#111"/g)?.length).toBeGreaterThanOrEqual(2);
    expect(svg).toContain('Aria - Level 5 Elementium (Weaver)');
  });
});

describe('official sheet fields', () => {
  const v = sheetValues(c, D);
  it('fills identity, scores, saves, skills and combat numbers', () => {
    expect(v.text['CharacterName']).toBe('Aria');
    expect(v.text['ClassLevel']).toBe('Elementium 5 (Weaver)');
    expect(v.text['Race ']).toBe('Human (Variant)');
    expect(v.text['CHA']).toBe('16'); // 15 + 1 variant human
    expect(v.text['CHamod']).toBe('+3');
    expect(v.text['ProfBonus']).toBe('+3');
    expect(v.text['ST Charisma']).toBe('+6'); // main ability save: +3 mod +3 prof
    expect(v.text['Persuasion']).toBe('+6');
    expect(v.text['Wpn Name']).toBe('Elemental Bolt');
    expect(v.text['Wpn1 AtkBonus']).toBe('+6');
    expect(v.text['AC']).toBe('13'); // leather armor: 11 + Dex modifier; Dex 15 -> +2
  });
  it('ticks proficient saves and skills only', () => {
    expect(v.checks).toContain('Check Box 22'); // CHA save
    expect(v.checks).toContain('Check Box 20'); // INT save (chosen)
    expect(v.checks).not.toContain('Check Box 11'); // STR save
    expect(v.checks).toContain('Check Box 36'); // Persuasion
    expect(v.checks).toContain('Check Box 26'); // Athletics
  });
  it('lists the Chakra node picks and the doubling in the proficiencies box', () => {
    const base = characterWithChoiceNodes();
    const skill = nodeChoiceOptions(base, D, STUDENT_NODE)[0]!.id;
    const withPicks = { ...base, nodePicks: { [STUDENT_NODE]: skill, [TOOL_MASTERY_NODE]: skill } };
    const text = sheetValues(withPicks, D).text['ProficienciesLang']!;
    for (const s of nodePickSummaries(withPicks, D)) expect(text).toContain(toWinAnsi(s.text));
    expect(text).toContain('proficiency doubled');
  });
  it('strips characters the standard PDF fonts cannot draw', () => {
    expect(toWinAnsi('It\u2019s a \u2013 test \u2192 ok')).toBe("It's a - test ? ok");
    for (const val of Object.values(v.text))
      // eslint-disable-next-line no-control-regex
      expect(val).toMatch(/^[\u0009\u000A\u0020-\u007E\u00A1-\u00FF]*$/);
  });
});

describe('fillable PDF', () => {
  it('fills every mapped field, stays editable, and appends tree + reference pages', async () => {
    const { bytes, missing } = await buildCharacterPdf(T, c, D, template);
    expect(missing).toEqual([]);
    const out = await PDFDocument.load(bytes);
    expect(out.getPageCount()).toBeGreaterThanOrEqual(4); // 2 sheet pages (no spell list for a character with no spells) + tree + reference
    const form = out.getForm();
    expect(form.getFields().length).toBeGreaterThan(100); // still an editable form
    expect(form.getFields().length).toBeLessThan(200); // the spell page's fields went with its page
    expect(() => form.getTextField('Spellcasting Class 2')).toThrow();
    expect(form.getTextField('CharacterName').getText()).toBe('Aria');
    expect(form.getTextField('STR').getText()).toBe('8');
    expect(form.getCheckBox('Check Box 22').isChecked()).toBe(true);
    expect(form.getCheckBox('Check Box 11').isChecked()).toBe(false);
  }, 60000);
  it('keeps the spell page for a character that can cast: Magic Initiate, or a racial spell', async () => {
    const pages = async (over: Parameters<typeof newCharacter>[0]) => {
      const { bytes } = await buildCharacterPdf(T, newCharacter({ ...c, ...over }), D, template);
      const out = await PDFDocument.load(bytes);
      return { n: out.getPageCount(), form: out.getForm() };
    };
    const base = await pages({});
    const feat = await pages({
      raceFeats: [{ featId: 'magic-initiate--phb', abilityPicks: ['cha'] }],
    });
    const tiefling = await pages({ raceId: 'tiefling--phb', racePicks: [], raceFeats: [] });
    expect(feat.n).toBe(base.n + 1);
    expect(tiefling.n).toBe(base.n + 1);
    expect(feat.form.getTextField('Spellcasting Class 2')).toBeTruthy();
    expect(tiefling.form.getFields().length).toBeGreaterThan(300);
  }, 120000);
  it('lists Evasive Ward, Gale Ward, Slipstream and Windrunner for a Weaver with no bar note (bar removed, Round L)', () => {
    const air = [
      'outer-air-mobility-d',
      'element-ring-air-2',
      'outer-air-mobility-g',
      'inner-r3-12',
    ];
    const lines = referenceBlocks(
      newCharacter({ ...c, taken: ['start', 'inner-r1-00', ...air] }),
      D,
      T,
    )
      .map((b) => b.text)
      .filter((t) => /^#\d+ /.test(t));
    for (const id of air) expect(lines.some((t) => t.includes(D.abilities[id]!.name))).toBe(true);
    expect(lines.some((t) => t.includes('does not work'))).toBe(false);
  });
  it('drops "(choose one)" once there is nothing to choose, keeps it otherwise', () => {
    expect(boltDamageLine('Fire', ['Fire'])).toBe('Fire - bolt damage: Fire');
    expect(boltDamageLine('Earth', ['Bludgeoning', 'Piercing'])).toContain('(choose one)');
  });
  it('reference text covers the elements the character uses', () => {
    const text = referenceBlocks(c, D)
      .map((b) => b.text)
      .join('\n');
    expect(text).toContain('Fire - bolt damage');
    expect(text).toContain('Earth - bolt damage');
    expect(text).toContain('Elemental Ward');
  });
  it("puts a Spirit's Calling (Aspect, picks, mix, Turning, Apex, Equilibrium, taste) on the reference pages", () => {
    const sp = newCharacter({
      name: 'Dusk',
      level: 15,
      calling: 'spirit',
      el1: 'light',
      el2: 'dark',
      mainElement: 'light',
      spiritPicks: ['dark', 'dark', 'dark'],
      spiritMix: 'hellfire',
      spiritTurning: 'dusk',
      spiritTaste: 'fire',
    });
    const text = referenceBlocks(sp, D)
      .map((b) => b.text)
      .join('\n');
    for (const part of [
      'Aspect',
      'Withering Gaze',
      'Hellfire',
      'Dusk Turning',
      'Nadir',
      'Equilibrium',
      'Taste of Fire',
    ])
      expect(text, part).toContain(part);
    expect(text).toContain('Your Rank: Dawn 0, Dusk 4');
  });
  it("puts a Weaver's Calling (Weave, both cards, Deepening, Binding, Body, Apex) on the reference pages and paginates like Spirit", async () => {
    const wv = (level: number) =>
      newCharacter({
        name: 'Wefa',
        level,
        calling: 'weaver',
        el1: 'fire',
        el2: 'earth',
        mainElement: 'fire',
        weaverDeepening: ['fire-off', 'earth-def', 'earth-util'],
        weaverBinding: level >= 10 ? 'harmony' : null,
      });
    const text = (level: number) =>
      referenceBlocks(wv(level), D)
        .map((b) => b.text)
        .join('\n');
    const t3 = text(3),
      t10 = text(10),
      t15 = text(15);
    for (const m of weaverMixes(wv(3), D)) {
      expect(t3).toContain(m.name);
      expect(t3).toContain(m.bend);
    }
    expect(t3).toContain('Combo');
    expect(t3).not.toContain('Deepening:');
    expect(t10).toContain('Deepening: Fire');
    expect(t10).toContain('Harmony Binding');
    expect(t15).toContain('Apex, level 15');
    const pages: number[] = [];
    for (const lv of [3, 10, 15]) {
      const pdf = await PDFDocument.load(await buildReferencePdf(T, wv(lv), D));
      pages.push(pdf.getPageCount());
    }
    expect(pages[0]).toBeGreaterThanOrEqual(2);
    expect(pages[1]!).toBeGreaterThanOrEqual(pages[0]!);
    expect(pages[2]!).toBeGreaterThanOrEqual(pages[1]!);
    expect(pages[2]!).toBeGreaterThan(pages[0]!); // tree page + reference pages (3/4/4 when written)
  }, 60000);
});

describe('reference page layout keeps paragraphs whole', () => {
  const H = 792,
    capacity = Math.floor((H - 48 - 54) / 13) + 1;
  const pagesOf = (lines: { page: number }[]) => new Set(lines.map((l) => l.page)).size;
  it('moves a paragraph that does not fit to the next page instead of cutting it', () => {
    const plan = layoutBlocks([{ lines: 50 }, { lines: 8 }], H);
    expect(plan[0]!.every((l) => l.page === 0)).toBe(true);
    expect(plan[1]!.every((l) => l.page === 1)).toBe(true);
    expect(plan[1]![0]!.y).toBe(54);
  });
  it('keeps a heading with the paragraph after it', () => {
    const plan = layoutBlocks([{ lines: 50 }, { heading: true, lines: 1 }, { lines: 6 }], H);
    expect(plan[1]![0]!.page).toBe(plan[2]![0]!.page);
    expect(plan[1]![0]!.page).toBe(1);
  });
  it('splits only a paragraph taller than a whole page', () => {
    const plan = layoutBlocks([{ lines: 10 }, { lines: capacity + 20 }], H);
    expect(pagesOf(plan[1]!)).toBe(2);
  });
  it('never cuts a paragraph that fits on a page, whatever the mix of blocks', () => {
    let seed = 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let t = 0; t < 200; t++) {
      const blocks = Array.from({ length: 30 }, () =>
        rnd() < 0.2 ? { heading: true, lines: 1 } : { lines: 1 + Math.floor(rnd() * 30) },
      );
      const plan = layoutBlocks(blocks, H);
      blocks.forEach((b, i) => {
        if (b.lines <= capacity - 1) expect(pagesOf(plan[i]!), `block ${i}`).toBe(1);
      });
      plan.flat().forEach((l) => expect(l.y).toBeLessThanOrEqual(H - 48));
    }
  });
});
