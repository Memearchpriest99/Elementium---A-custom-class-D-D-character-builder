import type { ReactNode } from 'react';
import { CALLINGS, ELEMENTS, EL_NAME, type Calling, type Element } from '../core/config';
import { ELEMENT_COLOR } from './ElementIcon';

/**
 * Calling colours (Ron review, ticket 03, revised 2026-12-03 after the user's palette review). Master is a crimson red,
 * Weaver a royal blue (versatility, kept apart from Water and Dark in CIE Lab). Spirit has no single colour: its text
 * shimmers between white-gold light and purple dark via the `.kw-spirit` / `.spirit-shimmer` CSS classes (styles.css,
 * custom properties `--spirit-light`, `--spirit-dark`, `--spirit-gradient`). `CALLING_COLOR.spirit` is only the documented
 * solid fallback for places that need one flat colour (SVG strokes, canvas, the PDF): a pale lavender-white.
 */
export const CALLING_COLOR: Record<Calling, string> = {
  master: '#ff5566',
  spirit: '#efe3ff',
  weaver: '#5c8eff',
};
/** The two ends of Spirit's light-to-dark gradient (mirrored by `--spirit-light` / `--spirit-dark` in styles.css). */
export const SPIRIT_GRADIENT = { light: '#fff1c2', dark: '#9d5cff' } as const;
export const CALLING_NAME: Record<Calling, string> = {
  master: 'Master',
  spirit: 'Spirit',
  weaver: 'Weaver',
};

/** Every keyword colour by key (element id or Calling id). */
export const KEYWORD_COLOR: Record<Element | Calling, string> = {
  ...ELEMENT_COLOR,
  ...CALLING_COLOR,
};

export type KeywordSegment =
  | { text: string; kind: null }
  | { text: string; kind: 'element'; id: Element }
  | { text: string; kind: 'calling'; id: Calling };

const WORDS: Record<string, { kind: 'element'; id: Element } | { kind: 'calling'; id: Calling }> =
  {};
for (const e of ELEMENTS) WORDS[EL_NAME[e].toLowerCase()] = { kind: 'element', id: e };
for (const c of CALLINGS) WORDS[CALLING_NAME[c].toLowerCase()] = { kind: 'calling', id: c };
const PATTERN = new RegExp(`\\b(${Object.keys(WORDS).join('|')})\\b`, 'gi');

/** Splits text into plain and keyword (element name / Calling name) segments; whole words, any case. */
export function markupKeywords(text: string): KeywordSegment[] {
  const out: KeywordSegment[] = [];
  let last = 0;
  for (const m of text.matchAll(PATTERN)) {
    if (m.index > last) out.push({ text: text.slice(last, m.index), kind: null });
    out.push({ text: m[0], ...WORDS[m[0].toLowerCase()]! });
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push({ text: text.slice(last), kind: null });
  return out;
}

/** Colour-codes every string in a node tree (strings and arrays of them); elements and other nodes pass through. */
export function withKeywords(node: ReactNode): ReactNode {
  if (typeof node === 'string') return <Keywords text={node} />;
  if (Array.isArray(node))
    return node.map((n, i) => (typeof n === 'string' ? <Keywords key={i} text={n} /> : n));
  return node;
}

/** Renders text with its keywords colour-coded (in-app text only; the PDF stays plain). Dark gets a glow via CSS. */
export function Keywords({ text }: { text: string }): ReactNode {
  return markupKeywords(text).map((s, i) =>
    s.kind === null ? (
      s.text
    ) : (
      <span
        key={i}
        className={`kw kw-${s.id}`}
        style={s.id === 'spirit' ? undefined : { color: KEYWORD_COLOR[s.id] }}
      >
        {s.text}
      </span>
    ),
  );
}
