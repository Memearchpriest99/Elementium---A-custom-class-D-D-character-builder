// The shared scroll-frame style (docs/visual-theme.md): it exists, is built from tokens that read on the dark sky, and a real
// element wears it. Reads the stylesheet source, as overhaulLint.test.ts does.
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const HERE = dirname(fileURLToPath(import.meta.url));
const read = (p: string) => readFileSync(resolve(HERE, p), 'utf8');
const css = read('scrollFrame.css');

/** WCAG relative luminance of a #rrggbb colour. */
function lum(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}
const contrast = (a: string, b: string) => {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi! + 0.05) / (lo! + 0.05);
};
const token = (name: string) => {
  const m = css.match(new RegExp(`--${name}:\\s*(#[0-9a-fA-F]{6})`));
  expect(m, `token --${name} is a plain hex value`).not.toBeNull();
  return m![1]!;
};

describe('scroll frame style', () => {
  it('defines the reusable .scroll-frame class', () => {
    expect(css).toMatch(/\.scroll-frame\s*\{/);
  });

  it('its border and text read against the dark sky background', () => {
    const sky = '#05070d'; // --bg in styles.css
    expect(contrast(token('scroll-edge'), sky)).toBeGreaterThanOrEqual(3); // WCAG non-text contrast
    expect(contrast(token('scroll-ink'), token('scroll-paper'))).toBeGreaterThanOrEqual(7);
    expect(contrast(token('scroll-paper'), sky)).toBeGreaterThanOrEqual(1.5);
  });

  it('is dark blue, a little lighter and a different hue than the app panel (small but noticeable contrast)', () => {
    const panel = '#0b1020'; // --panel in styles.css
    const paper = token('scroll-paper');
    const ratio = contrast(paper, panel);
    expect(ratio).toBeGreaterThanOrEqual(1.15);
    expect(ratio).toBeLessThanOrEqual(2);
    expect(paper.toLowerCase()).not.toBe(panel);
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(paper.slice(i, i + 2), 16));
    expect(b!).toBeGreaterThan(r!); // blue
    expect(b!).toBeGreaterThan(g!);
    expect(contrast(token('scroll-muted'), paper)).toBeGreaterThanOrEqual(4.5);
  });

  it('is one shared style: torn small variant and a wide variant with rolled ends, vector/CSS only', () => {
    expect(css).toMatch(/\.scroll-frame--wide::after\s*\{/); // the rolls
    expect(css).toMatch(/\.scroll-frame::before\s*\{[^}]*mask-image/); // the torn paper shape
    expect(css).not.toMatch(/url\((?!"data:image\/svg)/); // no bitmap texture of the reference images
    expect(css).not.toMatch(/\.(png|jpe?g|webp|avif)/);
    expect(css).not.toMatch(/\bfilter:\s*(blur|url)/); // frame cost: no heavy filters
  });

  it('wide boxes wear the rolled variant', () => {
    expect(read('builder/Section.tsx')).toContain('scroll-frame--wide');
    expect(read('play/PlayParts.tsx')).toContain('scroll-frame--wide');
  });

  it('no box keeps the old frame: fieldsets, proficiency groups and fixed equipment wear the scroll', () => {
    for (const f of ['builder/steps/Calling.tsx', 'builder/steps/Feats.tsx']) {
      const src = read(f);
      expect(src).not.toMatch(/<fieldset(?![^>]*scroll-frame)/);
    }
    expect(read('builder/steps/Skills.tsx')).toContain('prof-section scroll-frame');
    expect(read('builder/steps/Equipment.tsx')).toContain('equip-fixed scroll-frame');
    expect(read('builder/steps/Race.tsx')).toContain('race-card-stats scroll-frame');
    expect(read('builder/steps/Background.tsx')).toContain('bg-card scroll-frame');
  });

  it('the hover glow also shows on keyboard focus', () => {
    expect(css).toMatch(/\.scroll-frame--hover:hover,\s*\.scroll-frame--hover:focus-within\s*\{/);
  });

  it('every Sheet step block wears the hover-glow frame', () => {
    expect(read('builder/steps/Sheet.tsx')).toContain(
      'review-section scroll-frame scroll-frame--hover',
    );
  });

  it('is imported by the app and used on a real element', () => {
    expect(read('../main.tsx')).toContain('./ui/scrollFrame.css');
    expect(read('builder/Section.tsx')).toContain('scroll-frame');
  });
});
