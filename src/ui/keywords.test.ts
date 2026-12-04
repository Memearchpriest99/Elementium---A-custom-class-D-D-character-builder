import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { ELEMENT_COLOR } from './ElementIcon';
import { CALLING_COLOR, KEYWORD_COLOR, SPIRIT_GRADIENT, markupKeywords } from './keywords';

const lab = (hex: string): [number, number, number] => {
  const c = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  const [r, g, b] = c as [number, number, number];
  const xyz = [
    (0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047,
    0.2126 * r + 0.7152 * g + 0.0722 * b,
    (0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883,
  ];
  const f = xyz.map((t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116)) as [
    number,
    number,
    number,
  ];
  return [116 * f[1] - 16, 500 * (f[0] - f[1]), 200 * (f[1] - f[2])];
};
const dE = (a: string, b: string) =>
  Math.hypot(...(lab(a).map((v, i) => v - lab(b)[i]!) as [number, number, number]));
const lum = (hex: string) => lab(hex)[0];

describe('keyword palette', () => {
  it('every keyword colour is bright enough to read on the dark sky', () => {
    for (const c of Object.values(KEYWORD_COLOR)) expect(lum(c)).toBeGreaterThan(60);
  });
  it('Master and Weaver stay clear of every element colour and of each other', () => {
    const solid = [CALLING_COLOR.master, CALLING_COLOR.weaver];
    for (const c of solid) {
      for (const e of Object.values(ELEMENT_COLOR)) expect(dE(c, e)).toBeGreaterThan(20);
    }
    expect(dE(solid[0]!, solid[1]!)).toBeGreaterThan(25);
  });
  it('Master is red and Weaver is blue', () => {
    const [, ma, mb] = lab(CALLING_COLOR.master);
    expect(ma).toBeGreaterThan(60);
    expect(mb).toBeGreaterThan(20);
    expect(lab(CALLING_COLOR.weaver)[2]).toBeLessThan(-40);
  });
  it('Spirit is animated light-to-dark; its solid fallback and gradient ends are bright enough', () => {
    expect(lum(SPIRIT_GRADIENT.light)).toBeGreaterThan(lum(SPIRIT_GRADIENT.dark));
    expect(lum(SPIRIT_GRADIENT.dark)).toBeGreaterThan(45);
  });
});

describe('markupKeywords', () => {
  it('splits text into plain and keyword segments', () => {
    expect(markupKeywords('Fire and Dark meet')).toEqual([
      { text: 'Fire', kind: 'element', id: 'fire' },
      { text: ' and ', kind: null },
      { text: 'Dark', kind: 'element', id: 'dark' },
      { text: ' meet', kind: null },
    ]);
  });
  it('marks Callings', () => {
    expect(markupKeywords('A Weaver or a Spirit')).toEqual([
      { text: 'A ', kind: null },
      { text: 'Weaver', kind: 'calling', id: 'weaver' },
      { text: ' or a ', kind: null },
      { text: 'Spirit', kind: 'calling', id: 'spirit' },
    ]);
  });
  it('matches whole words only, any case, and keeps the written text', () => {
    expect(markupKeywords('fireball, Airborne')).toEqual([
      { text: 'fireball, Airborne', kind: null },
    ]);
    expect(markupKeywords('FIRE')).toEqual([{ text: 'FIRE', kind: 'element', id: 'fire' }]);
  });
  it('returns one plain segment when nothing matches and none for empty text', () => {
    expect(markupKeywords('nothing')).toEqual([{ text: 'nothing', kind: null }]);
    expect(markupKeywords('')).toEqual([]);
  });
});

describe('Spirit colours in CSS', () => {
  const css = readFileSync(new URL('./styles.css', import.meta.url), 'utf8');
  const prop = (name: string) =>
    new RegExp(`--spirit-${name}:\\s*(#[0-9a-fA-F]{6})`).exec(css)?.[1]?.toLowerCase();
  it('mirror the TS constants', () => {
    expect(prop('light')).toBe(SPIRIT_GRADIENT.light);
    expect(prop('dark')).toBe(SPIRIT_GRADIENT.dark);
    expect(prop('solid')).toBe(CALLING_COLOR.spirit);
  });
});
