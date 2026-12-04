import { describe, expect, it } from 'vitest';
import { placeList } from './dropdownPlacement';

const view = { width: 1000, height: 700 };
const btn = (top: number) => ({ top, bottom: top + 30, left: 100, width: 120 });

describe('placeList', () => {
  it('opens below when there is room', () => {
    const p = placeList(btn(100), { height: 200, width: 150 }, view);
    expect(p).toMatchObject({ top: 134, columns: 1 });
  });
  it('opens upward near the window bottom', () => {
    const p = placeList(btn(600), { height: 200, width: 150 }, view);
    expect(p.columns).toBe(1);
    expect(p.top).toBe(600 - 4 - 200);
  });
  it('lays a list taller than the window out in columns, inside the window', () => {
    const p = placeList(btn(300), { height: 1500, width: 150 }, view);
    expect(p.columns).toBeGreaterThan(1);
    expect(p.top).toBe(8);
    expect(p.left + p.width).toBeLessThanOrEqual(view.width - 8);
    expect(1500 / p.columns).toBeLessThanOrEqual(view.height - 16);
  });
  it('keeps the list inside the right edge', () => {
    const p = placeList(
      { top: 100, bottom: 130, left: 950, width: 40 },
      { height: 100, width: 200 },
      view,
    );
    expect(p.left + p.width).toBeLessThanOrEqual(992);
  });
});
