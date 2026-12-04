import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { describe, expect, it } from 'vitest';

// Structural and content checks on the hand-edited class document, docs/design/Elementium_4.docx.
// The docx is a zip; it is read with node:zlib only (no zip dependency).

const DOCX = path.join(import.meta.dirname, '../../docs/design/Elementium_4.docx');
const json = <T>(name: string): T =>
  JSON.parse(fs.readFileSync(path.join(import.meta.dirname, 'class', name + '.json'), 'utf8')) as T;

function unzip(file: string): { names: string[]; read: (n: string) => string } {
  const buf = fs.readFileSync(file);
  let eocd = buf.length - 22;
  while (eocd >= 0 && buf.readUInt32LE(eocd) !== 0x06054b50) eocd--;
  if (eocd < 0) throw new Error('not a zip');
  const count = buf.readUInt16LE(eocd + 10);
  let p = buf.readUInt32LE(eocd + 16);
  const entries: { name: string; method: number; csize: number; local: number }[] = [];
  for (let i = 0; i < count; i++) {
    const nameLen = buf.readUInt16LE(p + 28);
    const extraLen = buf.readUInt16LE(p + 30);
    const commentLen = buf.readUInt16LE(p + 32);
    entries.push({
      name: buf.toString('utf8', p + 46, p + 46 + nameLen),
      method: buf.readUInt16LE(p + 10),
      csize: buf.readUInt32LE(p + 20),
      local: buf.readUInt32LE(p + 42),
    });
    p += 46 + nameLen + extraLen + commentLen;
  }
  return {
    names: entries.map(e => e.name),
    read: n => {
      const e = entries.find(x => x.name === n);
      if (!e) throw new Error('missing ' + n);
      const start = e.local + 30 + buf.readUInt16LE(e.local + 26) + buf.readUInt16LE(e.local + 28);
      const data = buf.subarray(start, start + e.csize);
      return (e.method === 8 ? zlib.inflateRawSync(data) : data).toString('utf8');
    },
  };
}

const dec = (s: string) =>
  s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '');
const ptext = (p: string) =>
  dec([...p.matchAll(/<w:t(?: [^>]*)?>([^<]*)<\/w:t>|<w:br\/>/g)].map(a => a[1] ?? ' ').join('')).trim();

interface Para {
  style: string;
  text: string;
  xml: string;
  inTable: boolean;
}
interface Table {
  grid: number[];
  rows: { cells: number; text: string[] }[];
  xml: string;
}
const zip = unzip(DOCX);
const docXml = zip.read('word/document.xml');
const stylesXml = zip.read('word/styles.xml');
const paras: Para[] = [];
const tables: Table[] = [];
{
  const body = docXml.slice(docXml.indexOf('<w:body>'));
  const toks = body.matchAll(/<w:tbl>[\s\S]*?<\/w:tbl>|<w:p[ >][\s\S]*?<\/w:p>/g);
  for (const [t] of toks) {
    if (t.startsWith('<w:tbl>')) {
      const grid = [...(t.match(/<w:tblGrid>[\s\S]*?<\/w:tblGrid>/)?.[0] ?? '').matchAll(/<w:gridCol w:w="(\d+)"/g)].map(
        m => Number(m[1]),
      );
      const rows = [...t.matchAll(/<w:tr[ >][\s\S]*?<\/w:tr>/g)].map(r => {
        const tcs = [...r[0].matchAll(/<w:tc>[\s\S]*?<\/w:tc>/g)].map(c => c[0]);
        const cells = tcs.reduce((n, c) => n + +(c.match(/<w:gridSpan w:val="(\d+)"/)?.[1] ?? 1), 0);
        return { cells, text: tcs.map(c => [...c.matchAll(/<w:p[ >][\s\S]*?<\/w:p>/g)].map(p => ptext(p[0])).join('\n')) };
      });
      tables.push({ grid, rows, xml: t });
      for (const p of t.matchAll(/<w:p[ >][\s\S]*?<\/w:p>/g))
        paras.push({ style: p[0].match(/<w:pStyle w:val="([^"]+)"/)?.[1] ?? '', text: ptext(p[0]), xml: p[0], inTable: true });
    } else {
      paras.push({ style: t.match(/<w:pStyle w:val="([^"]+)"/)?.[1] ?? '', text: ptext(t), xml: t, inTable: false });
    }
  }
}
const fullText = norm(paras.map(p => p.text).join(' '));
const headings = paras.filter(p => /^Heading[1-6]$/.test(p.style));
const headingTexts = headings.map(h => h.text);
const ordinal = (n: number) => `${n}${n % 100 >= 11 && n % 100 <= 13 ? 'th' : (['th', 'st', 'nd', 'rd'][n % 10] ?? 'th')}`;

function strings(v: unknown, min = 20, out: string[] = []): string[] {
  if (typeof v === 'string') {
    if (v.length > min) out.push(v);
  } else if (Array.isArray(v)) v.forEach(x => strings(x, min, out));
  else if (v && typeof v === 'object') Object.values(v).forEach(x => strings(x, min, out));
  return out;
}

function namesIn(v: unknown, out: string[] = []): string[] {
  if (Array.isArray(v)) v.forEach(x => namesIn(x, out));
  else if (v && typeof v === 'object')
    for (const [k, x] of Object.entries(v)) {
      if (k === 'name' && typeof x === 'string') out.push(x);
      else namesIn(x, out);
    }
  return out;
}

interface ClassJson {
  levelTable: { level: number; prof: number; features: string[]; chakra: number }[];
  features: { name: string; level: number; text: string }[];
  elementBending: {
    elements: Record<string, { damage: string[]; utilities: string[]; effect: string }>;
    guardrails: string[];
  };
}
const cls = json<ClassJson>('elementium');
interface MasterJson {
  levels: Record<string, number>;
  elements: Record<
    string,
    {
      subElements: {
        name: string;
        signature: { name: string };
        twist: { name: string };
        deepening: { name: string };
        body: { name: string };
        apex: { name: string };
        imprints: { name: string }[];
      }[];
    }
  >;
}
const master = json<MasterJson>('masterCalling');
interface SpiritJson {
  aspect: { name: string };
  picks: unknown[];
  dip: { name: string }[];
  turnings: Record<string, { name: string; apex: { name: string } }>;
  equilibrium: { name: string };
}
const spirit = json<SpiritJson>('spiritCalling');
interface WeaverJson {
  mixes: { name: string; number: number }[];
  deepening: { features: { name: string }[] };
  bindings: Record<
    string,
    { name: string; feature: { name: string }; body: { name: string }; apex: { name: string } }
  >;
}
const weaver = json<WeaverJson>('weaverCalling');

describe('Elementium_4.docx package', () => {
  it('is a well-formed zip that starts with [Content_Types].xml', () => {
    expect(zip.names[0]).toBe('[Content_Types].xml');
    for (const n of ['word/document.xml', 'word/styles.xml', 'word/numbering.xml', '_rels/.rels'])
      expect(zip.names).toContain(n);
    expect(docXml.startsWith('<?xml')).toBe(true);
    expect(docXml.trimEnd().endsWith('</w:document>')).toBe(true);
  });
});

describe('Elementium_4.docx structure', () => {
  it('defines the heading styles it uses', () => {
    for (const id of ['Title', 'Heading1', 'Heading2', 'Heading3', 'Heading4', 'Heading5'])
      expect(stylesXml).toContain(`w:styleId="${id}"`);
    const used = new Set(paras.map(p => p.style).filter(Boolean));
    for (const s of used) expect(stylesXml, `style ${s} is used but not defined`).toContain(`w:styleId="${s}"`);
  });

  it('has no empty headings and no empty spacer paragraphs', () => {
    expect(headings.length).toBeGreaterThan(100);
    for (const h of headings) expect(h.text, 'empty heading').not.toBe('');
    const empty = paras.filter(p => !p.inTable && p.text === '');
    expect(empty.length, 'empty body paragraphs (use spacing, not blank lines)').toBe(0);
    expect(docXml).not.toContain('w:type="page"'); // page breaks are paragraph properties, not blank paragraphs
  });

  it('has no direct-formatted fake headings', () => {
    const fake = paras.filter(p => {
      if (p.inTable || /^(Heading[1-6]|Title|Subtitle)$/.test(p.style) || p.style === 'ListParagraph' || p.text === '') return false;
      const runs = [...p.xml.matchAll(/<w:r[ >][\s\S]*?<\/w:r>/g)].map(r => r[0]);
      const allBold = runs.length > 0 && runs.every(r => /<w:b\/>/.test(r));
      const sized = runs.some(r => /<w:sz w:val="(2[6-9]|[3-9]\d)"/.test(r));
      const underlined = runs.some(r => /<w:u w:val="single"/.test(r));
      return (allBold && p.text.length < 90 && !/[.:]$/.test(p.text)) || sized || underlined;
    });
    expect(fake.map(p => p.text)).toEqual([]);
  });

  it('never skips a heading level going down', () => {
    let prev = 0;
    for (const h of headings) {
      const lvl = +h.style.slice(-1);
      expect(lvl, `heading "${h.text}" jumps from level ${prev}`).toBeLessThanOrEqual(prev + 1);
      prev = lvl;
    }
  });

  it('keeps every table rectangular with a consistent grid', () => {
    expect(tables.length).toBeGreaterThan(40);
    for (const t of tables) {
      expect(t.grid.length).toBeGreaterThan(0);
      for (const r of t.rows) expect(r.cells, `row "${r.text[0]}" in table "${t.rows[0]!.text[0]}"`).toBe(t.grid.length);
      const width = +(t.xml.match(/<w:tblW w:w="(\d+)"/)?.[1] ?? 0);
      expect(t.grid.reduce((a, b) => a + b, 0)).toBe(width);
      expect(width).toBeLessThanOrEqual(10466); // A4 with 0.5 inch margins
    }
  });
});

describe('Elementium_4.docx class content', () => {
  it('has the Quick Build and Adjudicating Bend sidebars', () => {
    for (const [title, words] of [
      ['Quick Build', ['First', 'Second', 'Third', 'Fourth']],
      ['Adjudicating Bend', ['Scale.', 'Harm.', 'Spell.', 'Rulings.', 'Examples.', 'Weaver and Spirit.']],
    ] as const) {
      const side = tables.find(t => t.rows.length === 1 && t.grid.length === 1 && t.rows[0]!.text[0]!.startsWith(title));
      expect(side, `sidebar ${title}`).toBeDefined();
      for (const w of words) expect(side!.rows[0]!.text[0]).toContain(w);
      expect(side!.xml).toMatch(new RegExp(`<w:pStyle w:val="Heading\\d"/>[\\s\\S]*?${title}`));
    }
  });

  it('matches the level table to elementium.json', () => {
    const t = tables.find(x => x.rows[0]!.text[0] === 'Level' && x.rows.length === 21)!;
    expect(t).toBeDefined();
    expect(t.rows[0]!.text.join('|').replace(/\n/g, ' ')).toBe(
      'Level|Proficiency Bonus|Features|Chakra (Master)|Chakra (Weaver)|Chakra (Spirit)|Chi Points|Bending Uses per Action',
    );
    for (const row of cls.levelTable) {
      const [lvl, prof, feats, cm, cw, cs, chi, uses] = t.rows[row.level]!.text;
      expect(Number(lvl)).toBe(row.level);
      expect(prof).toBe(`+${row.prof}`);
      expect(feats).toBe(row.features.length ? row.features.join(', ') : '-');
      const base = row.chakra || 0;
      expect(cm).toBe(base ? String(base + Math.floor(row.level / 2)) : '-');
      expect(cw).toBe(base ? String(base) : '-');
      expect(cs).toBe(base ? String(base + Math.floor(row.level / 3)) : '-');
      expect(Number(chi)).toBe(row.level + row.prof);
      expect(Number(uses)).toBe(row.level < 5 ? 1 : row.level < 11 ? 3 : 4);
    }
  });

  it('gives every class feature a heading, in level order, opening with its level', () => {
    let lastIdx = -1;
    let lastLevel = 0;
    for (const f of [...cls.features].sort((a, b) => a.level - b.level)) {
      const idx = headings.findIndex(h => h.text === f.name && h.style === 'Heading2');
      expect(idx, `heading for ${f.name}`).toBeGreaterThanOrEqual(0);
      if (f.level > lastLevel) expect(idx, `${f.name} (level ${f.level}) is out of level order`).toBeGreaterThan(lastIdx);
      lastIdx = Math.max(lastIdx, idx);
      lastLevel = f.level;
      const next = paras[paras.indexOf(headings[idx]!) + 1];
      expect(next?.text, `${f.name} opens with its level`).toContain(`${ordinal(f.level)} level`);
      // every feature in a level row of the table is a heading (Calling features are explained under Elemental Affinities)
    }
    for (const row of cls.levelTable) for (const n of row.features.filter(x => x !== 'Elemental Calling Feature')) expect(headingTexts).toContain(n);
  });

  it('carries the reworded and cross-checked feature mechanics', () => {
    const wi = cls.features.find(f => f.name === 'Elemental Ward Improvement')!.text;
    expect(fullText).toContain(norm(wi));
    for (const s of [
      'before level 5 this costs no chi',
      'free before level 5',
      'being a Reaction, it can be used once per round',
      'only one use of an Action can be a Blast',
    ])
      expect(fullText, s).toContain(norm(s));
    for (const g of cls.elementBending.guardrails) expect(fullText).toContain(norm(g));
  });

  it('lists every element damage type, effect and utility', () => {
    for (const d of Object.values(cls.elementBending.elements)) {
      expect(fullText).toContain(norm(d.effect));
      for (const u of d.utilities) expect(fullText).toContain(norm(u));
    }
  });
});

describe('Elementium_4.docx Multiclassing', () => {
  it('has a one-paragraph Multiclassing section that bans multiclassing in both directions', () => {
    const i = headings.findIndex(h => h.text === 'Multiclassing' && h.style === 'Heading2');
    expect(i).toBeGreaterThanOrEqual(0);
    // after Elemental Wholeness, before Elemental Affinities
    expect(i).toBeGreaterThan(headings.findIndex(h => h.text === 'Elemental Wholeness'));
    expect(headings[i + 1]!.text).toBe('Elemental Affinities');
    const at = paras.indexOf(headings[i]!);
    const body = paras.slice(at + 1, paras.indexOf(headings[i + 1]!));
    expect(body.length).toBe(1);
    expect(body[0]!.style).toBe('');
    expect(norm(body[0]!.text)).toContain(norm('Elementium cannot be multiclassed'));
    expect(norm(body[0]!.text)).toContain(norm('another class'));
  });
});

describe('Elementium_4.docx Callings', () => {
  it('has a heading for every Master sub-element and its features', () => {
    for (const el of Object.values(master.elements))
      for (const s of el.subElements) {
        expect(headings.some(h => h.text === s.name && h.style === 'Heading4'), `sub-element ${s.name}`).toBe(true);
        const lv = master.levels;
        for (const [lvl, name] of [
          [lv.discovery, s.signature.name],
          [lv.discovery, s.twist.name],
          [lv.deepening, s.deepening.name],
          [lv.body, s.body.name],
          [lv.apex, s.apex.name],
        ] as const)
          expect(headingTexts, `${s.name}: ${name}`).toContain(`Level ${lvl}: ${name}`);
        for (const i of s.imprints) expect(fullText).toContain(norm(i.name));
      }
  });

  it('carries every Master, Spirit and Weaver text verbatim (modulo punctuation)', () => {
    const missing: string[] = [];
    for (const file of ['masterCalling', 'spiritCalling', 'weaverCalling'])
      for (const s of strings(json(file))) if (!fullText.includes(norm(s))) missing.push(`${file}: ${s.slice(0, 70)}`);
    expect(missing).toEqual([]);
  });

  it('names every Spirit feature and uses Level headings for the Spirit and Weaver features', () => {
    const names = [
      spirit.aspect.name,
      ...namesIn(spirit.picks),
      ...spirit.dip.map(d => d.name),
      ...Object.values(spirit.turnings).flatMap(t => [t.name, t.apex.name]),
      spirit.equilibrium.name,
    ];
    for (const n of names) expect(fullText, n).toContain(norm(n));
    for (const h of ['Level 3: Aspect', 'Levels 3, 7 and 14: The Picks', 'Level 7: The Dip', 'Level 10: The Turning', 'Level 15: Equilibrium'])
      expect(headingTexts.some(t => t.startsWith(h)), h).toBe(true);
  });

  it('names every Weaver mix, Deepening feature and Binding', () => {
    expect(weaver.mixes.length).toBe(24);
    for (const m of weaver.mixes) expect(fullText, m.name).toContain(norm(m.name));
    expect(weaver.deepening.features.length).toBe(18);
    for (const f of weaver.deepening.features) expect(fullText, f.name).toContain(norm(f.name));
    for (const b of Object.values(weaver.bindings))
      for (const n of [b.name, b.feature.name, b.body.name, b.apex.name]) expect(fullText, n).toContain(norm(n));
    for (const h of ['Level 3: Weave', 'Level 7: Deepening', 'Level 10: The Binding', 'Level 14: Elemental Body', 'Level 15: Apex'])
      expect(headingTexts.some(t => t.startsWith(h)), h).toBe(true);
    // 12 legal pairs, one table each
    expect(headings.filter(h => h.style === 'Heading4' && / and /.test(h.text) && !/Level/.test(h.text)).length).toBe(12);
  });
});
