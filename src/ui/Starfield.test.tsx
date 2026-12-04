// @vitest-environment jsdom
// The sky canvas follows the tree camera: stars and nebulae move with pan, by a share of the tree's movement set by their depth.
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { camera, VIEW } from './camera';
import { Starfield } from './Starfield';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

/** Recorded canvas calls: each star is a fillRect (its centre), each nebula a large drawImage (its centre and size). */
let stars: [number, number][] = [];
let nebulae: [number, number, number][] = [];
let pending: ((now: number) => void) | null = null;

const savedCamera = { ...camera };
const roots: Root[] = [];

beforeEach(() => {
  const store: Record<PropertyKey, unknown> = {};
  const ctx = new Proxy(store, {
    get(t, p) {
      if (p in t) return t[p];
      if (p === 'fillRect')
        return (x: number, y: number, w: number, h: number) => stars.push([x + w / 2, y + h / 2]);
      if (p === 'drawImage')
        return (_img: unknown, x: number, y: number, w: number, h: number) => {
          // the bright-star sprites are small; the nebula sprites are hundreds of pixels across
          if (w > 40) nebulae.push([x + w / 2, y + h / 2, w]);
        };
      if (p === 'createRadialGradient') return () => ({ addColorStop: () => undefined });
      return () => undefined;
    },
    set(t, p, v) {
      t[p] = v;
      return true;
    },
  });
  HTMLCanvasElement.prototype.getContext = (() => ctx) as never;
  // reduced motion: no twinkle and no drift, so only the camera changes the frame
  const matches = (q: string) =>
    ({ matches: true, media: q, addEventListener() {}, removeEventListener() {} }) as never;
  (globalThis as { matchMedia?: unknown }).matchMedia = matches;
  globalThis.requestAnimationFrame = ((cb: (now: number) => void) => {
    pending = cb;
    return 1;
  }) as never;
  globalThis.cancelAnimationFrame = (() => undefined) as never;
  Object.assign(camera, { cx: 0, cy: 40, s: 0.62 });
});
afterEach(() => {
  act(() => {
    for (const r of roots.splice(0)) r.unmount();
  });
  document.body.innerHTML = '';
  Object.assign(camera, savedCamera);
});

/** Mounts the sky and returns a function that draws one frame with the current camera and returns the recorded calls. */
function mountSky() {
  const host = document.createElement('div');
  document.body.append(host);
  const root = createRoot(host);
  roots.push(root);
  act(() => {
    root.render(createElement(Starfield));
  });
  return () => {
    stars = [];
    nebulae = [];
    const draw = pending!;
    draw(0);
    return { stars: stars.slice(), nebulae: nebulae.slice() };
  };
}

describe('sky parallax on the canvas', () => {
  it('draws stars and nebulae on every frame, with the camera that is current', () => {
    const frame = mountSky();
    const f = frame();
    expect(f.stars.length).toBeGreaterThan(100);
    expect(f.nebulae.length).toBeGreaterThan(0);
  });

  it('panning the tree slides the stars the opposite way, each by a share of the tree movement set by depth', () => {
    const frame = mountSky();
    const before = frame();
    camera.cx += 10; // the camera pans 10 world units right
    const after = frame();
    // a pan does not change a star's height, so a star is the one drawn at the same y; stars culled at an edge drop out
    const unit = Math.min(innerWidth, innerHeight) / VIEW; // screen pixels per world unit at zoom 1 and depth 0
    const dxs: number[] = [];
    for (const [bx, by] of before.stars) {
      const same = after.stars.filter(([, ay]) => Math.abs(ay - by) < 1e-6);
      if (same.length !== 1) continue; // culled, or two stars share a row (then it is not a match)
      const dx = same[0]![0] - bx;
      // the camera moved right (cx += 10), so the sky moves left: dx < 0; a star at depth z moves z times the tree
      expect(dx).toBeLessThan(0);
      expect(-dx).toBeLessThanOrEqual(10 * 0.55 * unit + 1e-6);
      dxs.push(-dx);
    }
    expect(dxs.length).toBeGreaterThan(100);
    // stars sit at different depths, so they do not all move alike (that is what makes it parallax)
    expect(Math.max(...dxs) - Math.min(...dxs)).toBeGreaterThan(unit);
  });

  it('nebulae are deep (z 0.08-0.18) and so move less than the nearest stars', () => {
    const frame = mountSky();
    const before = frame();
    camera.cx += 10;
    const after = frame();
    const unit = Math.min(innerWidth, innerHeight) / VIEW;
    const nebMoves = before.nebulae.map((b, i) => -(after.nebulae[i]![0] - b[0]));
    expect(nebMoves.length).toBeGreaterThan(0);
    for (const m of nebMoves) {
      expect(m).toBeGreaterThan(0);
      expect(m).toBeLessThanOrEqual(10 * 0.18 * unit + 1e-6);
    }
    // the same pan moves the nearest stars further than the deepest nebula
    expect(Math.max(...nebMoves)).toBeLessThan(10 * 0.55 * unit);
  });

  it('zooming the tree grows the sky more for near layers than for far ones', () => {
    const frame = mountSky();
    const a = frame();
    camera.s = 0.62 * 1.5;
    const b = frame();
    const n = Math.min(a.nebulae.length, b.nebulae.length);
    expect(n).toBeGreaterThan(0);
    // a nebula's drawn width scales as zoom^z with z in 0.08-0.18: a 1.5x zoom grows it by less than 1.5x
    for (let i = 0; i < n; i++) {
      const ratio = b.nebulae[i]![2] / a.nebulae[i]![2];
      expect(ratio).toBeGreaterThan(1);
      expect(ratio).toBeLessThan(1.5 ** 0.18 + 1e-6);
    }
  });

  it('a camera that has not changed redraws nothing under reduced motion', () => {
    const frame = mountSky();
    frame();
    const pendingAfterFirst = pending;
    expect(pendingAfterFirst).not.toBeNull();
    // the frame callback re-arms itself; with no change it returns before drawing
    const again = (() => {
      stars = [];
      nebulae = [];
      pending!(0);
      return stars.length;
    })();
    expect(again).toBe(0);
  });
});
