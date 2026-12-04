// Ticket 33: the in-app character sheet boxes wear the shared scroll frame and stay readable on it.
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const HERE = dirname(fileURLToPath(import.meta.url));
const read = (p: string) => readFileSync(resolve(HERE, p), 'utf8');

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

describe('play screen scroll boxes', () => {
  it('every box component uses the scroll frame, with the hover glow', () => {
    const parts = read('PlayParts.tsx');
    expect(parts.match(/className="scroll-frame play-/g)?.length).toBeGreaterThanOrEqual(2); // Card, Stat
    expect(read('PlayNotes.tsx')).toContain('scroll-frame');
    expect(read('PlayVitals.tsx')).toContain('scroll-frame');
    expect(read('PlayStats.tsx')).toContain('scroll-frame');
  });

  it('the old plain panel borders are gone from the box rules', () => {
    const css = read('PlayScreen.css');
    for (const sel of ['.play-card', '.play-ability']) {
      const m = css.match(new RegExp('^' + sel.replace('.', '\\.') + '\\s*\\{[^}]*\\}', 'm'));
      expect(m, sel).not.toBeNull();
      expect(m![0]).not.toMatch(/border:|background:/);
    }
  });

  it('muted text on the parchment is readable', () => {
    const css = read('../scrollFrame.css');
    const m = css.match(/--scroll-muted:\s*(#[0-9a-fA-F]{6})/);
    expect(m).not.toBeNull();
    expect(contrast(m![1]!, '#1f3055')).toBeGreaterThanOrEqual(4.5);
    expect(read('PlayScreen.css')).toContain('--scroll-muted');
  });
});
