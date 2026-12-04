// @vitest-environment jsdom
// Mouse strings: full strength on other screens, much fainter on the Chakra page (dimStrings).
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { Starfield } from './Starfield';
import { STRING_ALPHA } from './constellation';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let pending: ((now: number) => void) | null = null;
let strokeAlphas: number[] = [];
const roots: Root[] = [];

beforeEach(() => {
  const store: Record<PropertyKey, unknown> = {};
  const ctx = new Proxy(store, {
    get(t, p) {
      if (p in t) return t[p];
      if (p === 'stroke') return () => strokeAlphas.push(t.globalAlpha as number);
      if (p === 'createRadialGradient') return () => ({ addColorStop: () => undefined });
      return () => undefined;
    },
    set(t, p, v) {
      t[p] = v;
      return true;
    },
  });
  HTMLCanvasElement.prototype.getContext = (() => ctx) as never;
  (globalThis as { matchMedia?: unknown }).matchMedia = ((q: string) => ({
    matches: false,
    media: q,
    addEventListener() {},
    removeEventListener() {},
  })) as never;
  globalThis.requestAnimationFrame = ((cb: (now: number) => void) => {
    pending = cb;
    return 1;
  }) as never;
  globalThis.cancelAnimationFrame = (() => undefined) as never;
});
afterEach(() => {
  act(() => {
    for (const r of roots.splice(0)) r.unmount();
  });
  document.body.innerHTML = '';
});

/** Peak string opacity after the mouse has rested on the sky for a few seconds. */
function peakAlpha(dim: boolean): number {
  const host = document.createElement('div');
  document.body.append(host);
  const root = createRoot(host);
  roots.push(root);
  act(() => {
    root.render(createElement(Starfield, { dimStrings: dim }));
  });
  strokeAlphas = [];
  let best = 0;
  // sweep the mouse over the sky so some bright stars are always near it
  for (let step = 0; step < 40; step++) {
    window.dispatchEvent(
      new MouseEvent('mousemove', {
        clientX: (step % 8) * 130 + 40,
        clientY: Math.floor(step / 8) * 150 + 60,
      }),
    );
    for (let f = 0; f < 10; f++) pending!(step * 1000 + f * 100);
    best = Math.max(best, ...strokeAlphas, 0);
  }
  return best;
}

describe('mouse strings on the Chakra page', () => {
  it('are drawn at the normal strength elsewhere', () => {
    expect(peakAlpha(false)).toBeGreaterThan(STRING_ALPHA * 0.5);
  });
  it('are drawn much fainter with dimStrings', () => {
    const dim = peakAlpha(true);
    expect(dim).toBeGreaterThan(0);
    expect(dim).toBeLessThan(STRING_ALPHA * 0.25);
  });
});
