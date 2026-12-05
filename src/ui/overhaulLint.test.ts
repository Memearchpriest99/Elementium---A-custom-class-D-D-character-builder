// Static, lint-style checks on the UI overhaul, reading the source files directly.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { createElement } from 'react';
import { describe, expect, it } from 'vitest';
import { ELEMENTS } from '../core/config';
import { ELEMENT_COLOR, ElementIcon } from './ElementIcon';

const SRC = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SELF = fileURLToPath(import.meta.url);

function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else out.push(p);
  }
  return out;
}
const rel = (p: string) => relative(SRC, p).split(sep).join('/');
const ALL = walk(SRC).filter((p) => p !== SELF);
const isCode = (p: string) => /\.(ts|tsx)$/.test(p);
const isTest = (p: string) => /\.test\.(ts|tsx)$/.test(p);
const read = (p: string) => readFileSync(p, 'utf8');
/** A source file with comments dropped, so prose about a banned API does not trip the check. */
const code = (p: string) =>
  read(p)
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|[^:])\/\/.*$/gm, '$1');

describe('no inner scrolling (ron review 2, ticket 04)', () => {
  const css = ALL.filter((p) => p.endsWith('.css'));
  it('no stylesheet sets overflow auto or scroll (only the tree canvas pans and zooms)', () => {
    const offenders = css
      .filter((p) => /overflow(-x|-y)?\s*:\s*[^;{}]*\b(auto|scroll|overlay)\b/.test(read(p)))
      .map(rel);
    expect(offenders).toEqual([]);
  });
  it('no max-height cap on a content box (boxes grow, the page scrolls)', () => {
    const offenders = css.filter((p) => /(^|[\s;{])max-height\s*:/m.test(read(p))).map(rel);
    expect(offenders).toEqual([]);
  });
  it('the page itself is not locked to the window height', () => {
    expect(read(join(SRC, 'ui/styles.css'))).not.toMatch(
      /html,\s*body,\s*#root\s*\{[^}]*overflow:\s*hidden/,
    );
  });
  it('no code scrolls an inner element', () => {
    const offenders = ALL.filter(isCode)
      .filter((p) => !isTest(p))
      .filter((p) => /\.scrollTop\s*=/.test(code(p)))
      .map(rel);
    expect(offenders).toEqual([]);
  });
});

describe('platform boundary', () => {
  it('only src/platform imports from @tauri-apps', () => {
    const offenders = ALL.filter(isCode)
      .filter((p) => !rel(p).startsWith('platform/'))
      .filter((p) =>
        /from\s+['"]@tauri-apps\/|import\(\s*['"]@tauri-apps\/|require\(\s*['"]@tauri-apps/.test(
          code(p),
        ),
      )
      .map(rel);
    expect(offenders).toEqual([]);
  });

  it('src/ui and src/state exist and are actually scanned', () => {
    const scanned = ALL.filter(isCode).map(rel);
    expect(scanned.some((p) => p.startsWith('ui/BurgerMenu'))).toBe(true);
    expect(scanned.some((p) => p.startsWith('state/store'))).toBe(true);
    expect(scanned.some((p) => p.startsWith('platform/files'))).toBe(true);
  });
});

describe('no web fonts from the network', () => {
  it('never references fonts.googleapis (the app is offline; fonts are bundled)', () => {
    const offenders = ALL.filter((p) => /\.(ts|tsx|css|html)$/.test(p))
      .filter((p) => read(p).includes('fonts.googleapis'))
      .map(rel);
    expect(offenders).toEqual([]);
  });
});

describe('element icons', () => {
  it('every element id has its own colour and its own shape', () => {
    expect(new Set(ELEMENTS.map((e) => ELEMENT_COLOR[e])).size).toBe(ELEMENTS.length);
    const shapes = ELEMENTS.map((e) =>
      [
        ...renderToStaticMarkup(createElement(ElementIcon, { element: e })).matchAll(
          /<(path|circle)[^>]*>/g,
        ),
      ]
        .map((m) => m[0])
        .join(''),
    );
    expect(shapes.every((s) => s.length > 0)).toBe(true);
    expect(new Set(shapes).size).toBe(ELEMENTS.length);
  });

  it('colours are plain hex values, so they also work in the SVG and PDF', () => {
    for (const e of ELEMENTS) expect(ELEMENT_COLOR[e]).toMatch(/^#[0-9a-f]{6}$/i);
  });
});

describe('no browser confirm() in the menu flows', () => {
  const FLOW = [
    'ui/BurgerMenu.tsx',
    'ui/MainMenu.tsx',
    'ui/fileActions.ts',
    'ui/App.tsx',
    'ui/builder/Builder.tsx',
    'ui/builder/steps/Tree.tsx',
    'ui/play/PlayScreen.tsx',
  ];
  it('uses in-app dialogs, not window.confirm', () => {
    for (const f of FLOW) {
      const text = code(join(SRC, f));
      expect(text, f).not.toMatch(/window\s*\.\s*confirm\b/);
      expect(text, f).not.toMatch(/(^|[^.\w])confirm\s*\(/);
      expect(text, f).not.toMatch(/\balert\s*\(/);
    }
  });

  it("the Save / Don't save / Cancel question is an in-app dialog", () => {
    const text = read(join(SRC, 'ui/BurgerMenu.tsx'));
    expect(text).toContain('role="dialog"');
    for (const label of ['Save', "Don't save", 'Cancel']) expect(text).toContain(label);
  });
});

describe('stylesheets', () => {
  it('every .css file under src/ui is imported by some source file', () => {
    const sources = ALL.filter(isCode);
    const imported = new Set<string>();
    for (const f of sources)
      for (const m of read(f).matchAll(/import\s+(?:[^'"]*\sfrom\s+)?['"]([^'"]+\.css)['"]/g)) {
        if (m[1]!.startsWith('.')) imported.add(resolve(dirname(f), m[1]!));
      }
    // fonts.open.css is the public copy's font set: publish-public swaps it over fonts.css, so nothing imports it
    const sheets = ALL.filter(
      (p) => p.endsWith('.css') && rel(p).startsWith('ui/') && !p.endsWith('.open.css'),
    );
    expect(sheets.length).toBeGreaterThan(10);
    expect(sheets.filter((p) => !imported.has(p)).map(rel)).toEqual([]);
  });

  it('every css import points at a file that exists', () => {
    for (const f of ALL.filter(isCode).filter((p) => !isTest(p)))
      for (const m of read(f).matchAll(/import\s+['"](\.[^'"]+\.css)['"]/g))
        expect(() => statSync(resolve(dirname(f), m[1]!)), `${rel(f)} -> ${m[1]}`).not.toThrow();
  });
});
