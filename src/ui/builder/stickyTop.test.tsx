// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { createElement, mountNode, unmountAll } from '../../testing/fixtures';
import { stickyTop, useStickyTop, STICKY_GAP, STICKY_BOTTOM_RESERVE } from './stickyTop';
import { readFileSync } from 'node:fs';

afterEach(unmountAll);

describe('stickyTop (pins a card, but lets a card taller than the window scroll with the page)', () => {
  it('a short card pins a small gap below the top', () => {
    expect(stickyTop(900, 300)).toBe(STICKY_GAP);
  });
  it('a card taller than the window gets a negative top so its bottom can be reached', () => {
    const top = stickyTop(650, 1200);
    expect(top).toBe(650 - 1200 - STICKY_BOTTOM_RESERVE);
    expect(top).toBeLessThan(0);
    // pinned at that top, the card's bottom sits exactly above the reserved strip
    expect(top + 1200).toBe(650 - STICKY_BOTTOM_RESERVE);
  });
  it('a card that just fits stays at the gap', () => {
    expect(stickyTop(650, 650 - STICKY_GAP - STICKY_BOTTOM_RESERVE)).toBe(STICKY_GAP);
  });
});

describe('Background detail card', () => {
  it('is a sticky column driven by the useStickyTop variable, never clipped', () => {
    const css = readFileSync('src/ui/builder/steps/Background.css', 'utf8');
    expect(css).toMatch(/position:\s*sticky/);
    expect(css).toMatch(/top:\s*var\(\s*--sticky-top/);
    expect(css).not.toMatch(/\.bg-detail\s*\{[^}]*overflow:\s*(hidden|auto|scroll)/);
  });
  it('the hook sets --sticky-top on the element', () => {
    function T() {
      const ref = useStickyTop<HTMLDivElement>();
      return createElement('div', { ref, id: 'x' });
    }
    const host = mountNode(createElement(T));
    expect(host.querySelector<HTMLElement>('#x')!.style.getPropertyValue('--sticky-top')).toMatch(
      /px$/,
    );
  });
});

describe('Background card CSS', () => {
  it('pins with a selector stronger than .scroll-frame (which sets position: relative)', async () => {
    const { readFileSync } = await import('node:fs');
    const css = readFileSync('src/ui/builder/steps/Background.css', 'utf8');
    expect(css).toMatch(/\.bg-layout > \.bg-detail\s*\{[^}]*position:\s*sticky/);
  });
});
