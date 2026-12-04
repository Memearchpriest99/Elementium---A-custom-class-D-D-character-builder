/**
 * Parser from docs/design/Weaver_Draft.md to the content of src/data/class/weaverCalling.json.
 * Pure (no Node imports) so scripts/weaver-from-draft.ts and src/data/weaverDraft.test.ts share it.
 *
 * Everything is taken from the draft except `levels` (level numbers are not written as data in the draft),
 * which is passed in from the existing JSON. Conventions applied when the JSON was first generated:
 * markdown emphasis (`**`) is removed, sentences keep the draft's own capitalisation (card lines start lowercase),
 * the Weave text is the first sentence of the L3 paragraph without the "(user answer ...)" note, and
 * `id`s are `vessel>payload` (cards) and `element-off|def|util` (Deepening features).
 */

export type WeaverJson = Record<string, unknown>;

const strip = (s: string): string => s.replace(/\*\*/g, '').replace(/\s+/g, ' ').trim();

/** Lines of the section whose heading line is exactly `heading` (up to the next heading of the same or a higher level). */
function section(lines: string[], heading: string): string[] {
  const start = lines.findIndex((l) => l === heading);
  if (start < 0) throw new Error(`Weaver_Draft.md: heading not found: ${heading}`);
  const level = /^#+/.exec(heading)![0].length;
  let end = lines.length;
  for (let i = start + 1; i < lines.length; i++) {
    const m = /^(#+) /.exec(lines[i]!);
    if (m && m[1]!.length <= level) {
      end = i;
      break;
    }
  }
  return lines.slice(start + 1, end);
}

/** First non-empty, non-bullet line of a section. */
function firstParagraph(sec: string[]): string {
  const l = sec.find((x) => x.trim() !== '' && !x.startsWith('- ') && !x.startsWith('|'));
  if (!l) throw new Error('Weaver_Draft.md: empty section');
  return l;
}

/** The bullet `- **Label:** text` of a section, text only (emphasis removed). */
function labelled(sec: string[], label: string): string {
  const prefix = `- **${label}:** `;
  const l = sec.find((x) => x.startsWith(prefix));
  if (!l) throw new Error(`Weaver_Draft.md: bullet not found: ${label}`);
  return strip(l.slice(prefix.length));
}

const ELEMENTS = ['earth', 'air', 'metal', 'water', 'wood', 'fire'];

export function parseWeaverDraft(md: string, levels: unknown): WeaverJson {
  const lines = md.replace(/\r\n/g, '\n').split('\n');

  const vocabulary = section(lines, '## Vocabulary')
    .filter((l) => l.startsWith('- '))
    .map((l) => strip(l.slice(2)));

  const l3 = section(lines, "### L3: Weave (replaces the Master's Signature and Twist)");
  const l3first = firstParagraph(l3);
  const cut = l3first.indexOf(' (user answer');
  const weaveText = strip(cut < 0 ? l3first : l3first.slice(0, cut)).replace(/\.?$/, '.');

  const l7 = section(lines, '### L7: Deepening');
  const l10 = section(lines, '### L10: Binding (replaces the Rite)');
  const l14 = section(lines, '### L14: Elemental Body');
  const l15 = section(lines, '### L15: Apex (by Binding, not by tally)');

  const extraLine = l14.find((l) => l.startsWith('Also at L14: '));
  if (!extraLine) throw new Error('Weaver_Draft.md: "Also at L14" line not found');

  // Deepening features table
  const featSec = section(lines, '## Deepening features (L7, and one more at L14)');
  const features: unknown[] = [];
  for (const row of featSec.filter((l) => l.startsWith('| **'))) {
    const cells = row
      .split('|')
      .slice(1, -1)
      .map((c) => c.trim());
    const element = strip(cells[0]!).toLowerCase();
    if (!ELEMENTS.includes(element))
      throw new Error(`Weaver_Draft.md: unknown element row ${element}`);
    (['off', 'def', 'util'] as const).forEach((role, i) => {
      const m = /^\*\*(.+?):\*\* (.*)$/.exec(cells[i + 1]!);
      if (!m) throw new Error(`Weaver_Draft.md: bad feature cell ${element}-${role}`);
      features.push({
        id: `${element}-${role}`,
        element,
        role,
        name: strip(m[1]!),
        text: strip(m[2]!),
      });
    });
  }

  // Bindings
  const bindings: Record<string, unknown> = {};
  for (const line of l10.filter((l) => l.startsWith('- **'))) {
    const m = /^- \*\*(\w+)\*\* \(prompt: (.*?)\)\. \*\*(\w+):\*\* (.*)$/.exec(line);
    if (!m) throw new Error(`Weaver_Draft.md: bad Binding line: ${line.slice(0, 40)}`);
    const name = m[1]!;
    const id = name.toLowerCase();
    const body = l14.find((l) => l.startsWith(`- **${name} Body:** `));
    if (!body) throw new Error(`Weaver_Draft.md: ${name} Body line not found`);
    const apex = l15.find((l) => new RegExp(`^- \\*\\*[^*]+ \\(${name}\\):\\*\\* `).test(l));
    if (!apex) throw new Error(`Weaver_Draft.md: ${name} Apex line not found`);
    const am = /^- \*\*(.+?) \(\w+\):\*\* (.*)$/.exec(apex)!;
    bindings[id] = {
      id,
      name,
      prompt: strip(m[2]!),
      feature: { name: m[3]!, text: strip(m[4]!) },
      body: { name: `${name} Body`, text: labelled([body], `${name} Body`) },
      apex: { name: am[1]!, text: strip(am[2]!) },
    };
  }

  // The 24 cards
  const cardsSec = section(lines, '## Stage 2: the 24 mix cards');
  const conventions = cardsSec.find((l) => l.startsWith('Conventions:'));
  if (!conventions) throw new Error('Weaver_Draft.md: Conventions paragraph not found');
  const mixes: unknown[] = [];
  const header = /^\*\*(\d+)\. (.+?) \((\w+)>(\w+)\)\*\* · (.+?) · verb: (.+)$/;
  for (let i = 0; i < cardsSec.length; i++) {
    const h = header.exec(cardsSec[i]!);
    if (!h) continue;
    const block: string[] = [];
    for (let j = i + 1; j < cardsSec.length && cardsSec[j]!.startsWith('- '); j++)
      block.push(cardsSec[j]!);
    mixes.push({
      id: `${h[3]!.toLowerCase()}>${h[4]!.toLowerCase()}`,
      number: Number(h[1]),
      name: h[2]!,
      vessel: h[3]!.toLowerCase(),
      payload: h[4]!.toLowerCase(),
      role: h[5]!,
      verb: h[6]!,
      bolt: labelled(block, 'Bolt'),
      twistBolt: labelled(block, 'Twist, Bolt'),
      twistBlast: labelled(block, 'Twist, Blast'),
      twistWard: labelled(block, 'Twist, Ward'),
      bend: labelled(block, 'Bend'),
    });
  }
  if (mixes.length !== 24)
    throw new Error(`Weaver_Draft.md: expected 24 mix cards, found ${mixes.length}`);

  return {
    levels,
    vocabulary,
    weave: {
      name: 'Weave',
      text: weaveText,
      combo: { name: 'Combo', text: labelled(l3, 'Combo') },
      focus: { name: 'Focus', text: labelled(l3, 'Focus') },
    },
    cardConventions: strip(conventions),
    mixes,
    deepening: {
      intro: strip(firstParagraph(l7)),
      note: strip(firstParagraph(featSec)),
      extra: strip(extraLine.slice('Also at L14: '.length)),
      features,
    },
    bindingIntro: strip(firstParagraph(l10)),
    bodyIntro: strip(firstParagraph(l14)),
    bindings,
  };
}

/** Line diff good enough for a readable failure message (first differing lines). */
export function diffText(expected: string, actual: string, max = 12): string {
  const a = expected.split('\n');
  const b = actual.split('\n');
  const out: string[] = [];
  for (let i = 0; i < Math.max(a.length, b.length) && out.length < max * 3; i++) {
    if (a[i] !== b[i])
      out.push(
        `line ${i + 1}:`,
        `  - json:  ${a[i] ?? '(missing)'}`,
        `  + draft: ${b[i] ?? '(missing)'}`,
      );
  }
  return out.join('\n');
}

/** Pretty-printed JSON as written to src/data/class/weaverCalling.json. */
export const toJsonText = (v: unknown): string => JSON.stringify(v, null, 2) + '\n';
