import { BAND_EDGES, EL_NAME, ELEMENTS } from '../core/config';
import { markerR, nodeNumbers, type Tree, type TreeNode } from '../core/buildTree';
import type { Character } from '../core/character/character';
import { implementationFor } from '../core/character/calling';
import { BODY_FONT, TITLE_FONT } from './printFonts';

const INK = '#111',
  FAINT = '#c8c8c8',
  MID = '#8a8a8a';
const f = (n: number) => +n.toFixed(2);

function node(n: TreeNode, taken: boolean): string {
  const fill = taken ? INK : '#fff';
  const common = `fill="${fill}" stroke="${INK}" stroke-width="1.6"`;
  const r = markerR(n);
  if (n.kind === 'start') {
    return `<circle cx="${f(n.x)}" cy="${f(n.y)}" r="${r + 6}" fill="none" stroke="${INK}" stroke-width="1"/><circle cx="${f(n.x)}" cy="${f(n.y)}" r="${r}" ${common}/>`;
  }
  if (n.kind === 'advanced') {
    const p = [
      [0, -r],
      [r, 0],
      [0, r],
      [-r, 0],
    ]
      .map(([dx, dy]) => `${f(n.x + dx!)},${f(n.y + dy!)}`)
      .join(' ');
    return `<polygon points="${p}" ${common}/>`;
  }
  if (n.band === 'ring' || n.band === 'element') {
    const side = n.band === 'ring' ? 10 : 8;
    return `<rect x="${f(n.x - side / 2)}" y="${f(n.y - side / 2)}" width="${side}" height="${side}" ${common}/>`;
  }
  return `<circle cx="${f(n.x)}" cy="${f(n.y)}" r="${r}" ${common}/>`;
}

/** Where to put a node's number: the direction (of 16) whose nearest connection is angularly furthest away. */
function labelSpot(T: Tree, n: TreeNode, off: number): { x: number; y: number } {
  const dirs = [...n.edges, ...n.weaver].map((id) =>
    Math.atan2(T.byId.get(id)!.y - n.y, T.byId.get(id)!.x - n.x),
  );
  let best = 0,
    bestGap = -1;
  for (let k = 0; k < 16; k++) {
    const a = (k * Math.PI) / 8;
    const gap = Math.min(
      Infinity,
      ...dirs.map((t) => Math.abs(Math.atan2(Math.sin(a - t), Math.cos(a - t)))),
    );
    if (gap > bestGap) {
      bestGap = gap;
      best = a;
    }
  }
  return { x: n.x + Math.cos(best) * off, y: n.y + Math.sin(best) * off };
}

/**
 * The tree as a self-contained print-theme SVG (black on white, no CSS variables or effects), with a
 * title block and a legend. Always the print theme, whatever the on-screen theme is.
 */
export function renderPrintSvg(T: Tree, c: Character): string {
  const taken = new Set(c.taken);
  const parts: string[] = [];
  for (const r of [40, 70, 100, 148, 178, 208, 252])
    parts.push(`<circle r="${r}" fill="none" stroke="${FAINT}" stroke-width="0.6"/>`);
  // outlines of the four regions (inner, outer, boundary, elemental mastery)
  for (const [r0, r1] of Object.values(BAND_EDGES)) {
    for (const r of r0 === 0 ? [r1] : [r0, r1])
      parts.push(`<circle r="${r}" fill="none" stroke="${MID}" stroke-width="1"/>`);
  }
  for (let k = 0; k < 8; k++) {
    const a = ((-90 + 22.5 + 45 * k) * Math.PI) / 180;
    parts.push(
      `<line x1="${f(Math.cos(a) * 130)}" y1="${f(Math.sin(a) * 130)}" x2="${f(Math.cos(a) * 362)}" y2="${f(Math.sin(a) * 362)}" stroke="${FAINT}" stroke-width="0.6"/>`,
    );
  }
  // text first, so it is drawn beneath edges and nodes
  ELEMENTS.forEach((el, k) => {
    const a = ((-90 + 45 * k) * Math.PI) / 180;
    parts.push(
      `<text x="${f(Math.cos(a) * 395)}" y="${f(Math.sin(a) * 395)}" text-anchor="middle" dominant-baseline="central" font-family="${TITLE_FONT}" font-size="15" letter-spacing="3" fill="${MID}">${EL_NAME[el].toUpperCase()}</text>`,
    );
  });
  // node numbers go beneath the connections, in the emptiest direction around each one
  const num = nodeNumbers(T);
  for (const n of T.nodes) {
    if (n.kind === 'start') continue;
    const p = labelSpot(T, n, markerR(n) + 6);
    parts.push(
      `<text x="${f(p.x)}" y="${f(p.y)}" text-anchor="middle" dominant-baseline="central" font-family="${BODY_FONT}" font-size="6.5" fill="${MID}">${num.get(n.id)}</text>`,
    );
  }
  for (const e of T.edges) {
    const a = T.byId.get(e.a)!,
      b = T.byId.get(e.b)!;
    const on = taken.has(e.a) && taken.has(e.b);
    if (e.kind === 'weaver' && c.calling !== 'weaver') continue;
    const dash = e.kind === 'crossing' ? ' stroke-dasharray="4 4"' : '';
    parts.push(
      `<line x1="${f(a.x)}" y1="${f(a.y)}" x2="${f(b.x)}" y2="${f(b.y)}" stroke="${on ? INK : MID}" stroke-width="${on ? 3 : 1.6}"${dash}/>`,
    );
  }
  for (const n of T.nodes) parts.push(node(n, taken.has(n.id)));

  const title = `${c.name || 'Unnamed'} - Level ${c.level} Elementium (${implementationFor(c.calling).name})`;
  const legend = [
    ['Ordinary', `<circle cx="0" cy="0" r="6" fill="#fff" stroke="${INK}" stroke-width="1.6"/>`],
    [
      'Advanced',
      `<polygon points="0,-8 8,0 0,8 -8,0" fill="#fff" stroke="${INK}" stroke-width="1.6"/>`,
    ],
    [
      'Boundary / mastery',
      `<rect x="-5" y="-5" width="10" height="10" fill="#fff" stroke="${INK}" stroke-width="1.6"/>`,
    ],
    ['Taken', `<circle cx="0" cy="0" r="6" fill="${INK}" stroke="${INK}" stroke-width="1.6"/>`],
    ...(c.calling === 'weaver'
      ? [
          [
            'Weaver connection',
            `<line x1="-12" y1="0" x2="12" y2="0" stroke="${MID}" stroke-width="1.6"/>`,
          ],
        ]
      : []),
    [
      'Band crossing',
      `<line x1="-12" y1="0" x2="12" y2="0" stroke="${MID}" stroke-width="1.6" stroke-dasharray="4 4"/>`,
    ],
  ]
    .map(
      ([label, shape], i) =>
        `<g transform="translate(${-400 + i * 135 + 14},432)">${shape}<text x="20" y="4" font-family="${BODY_FONT}" font-size="10.5" fill="${INK}">${label}</text></g>`,
    )
    .join('');
  const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-450 -470 900 940" width="900" height="940">
<rect x="-450" y="-470" width="900" height="940" fill="#fff"/>
<text x="0" y="-442" text-anchor="middle" font-family="${TITLE_FONT}" font-size="22" fill="${INK}">${esc(title)}</text>
${parts.join('\n')}
${legend}
</svg>`;
}
