// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LevelStars } from './LevelStars';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const roots: Root[] = [];
function mount(value: number, onChange = vi.fn()) {
  const host = document.createElement('div');
  document.body.append(host);
  const root = createRoot(host);
  roots.push(root);
  act(() => root.render(createElement(LevelStars, { value, onChange })));
  return { host, onChange };
}
afterEach(() => {
  act(() => roots.splice(0).forEach((r) => r.unmount()));
  document.body.innerHTML = '';
});
const slider = (h: HTMLElement) => h.querySelector<HTMLElement>('[role="slider"]')!;
const key = (h: HTMLElement, k: string) =>
  act(() => {
    slider(h).dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true }));
  });

describe('LevelStars', () => {
  it('draws 20 stars with no minimum or maximum captions', () => {
    const { host } = mount(5);
    expect(host.querySelectorAll('.level-star').length).toBe(20);
    expect(host.textContent).not.toMatch(/minimum|maximum|Level 1\b|Level 20/i);
    expect(host.textContent).toContain('Level 5');
  });

  it('lights the stars up to the chosen level and marks the chosen one', () => {
    const { host } = mount(7);
    expect(host.querySelectorAll('.level-star.lit').length).toBe(7);
    expect(host.querySelectorAll('.level-star.current').length).toBe(1);
    expect(host.querySelector('.level-star.current')?.getAttribute('data-level')).toBe('7');
    expect(host.querySelectorAll('.level-link.lit').length).toBe(6);
  });

  it('exposes slider semantics', () => {
    const s = slider(mount(3).host);
    expect(s.getAttribute('aria-valuemin')).toBe('1');
    expect(s.getAttribute('aria-valuemax')).toBe('20');
    expect(s.getAttribute('aria-valuenow')).toBe('3');
    expect(s.getAttribute('aria-valuetext')).toBe('Level 3');
    expect(s.getAttribute('aria-label')).toBeTruthy();
    expect(s.tabIndex).toBe(0);
  });

  it('changes level by keyboard and clamps at the ends', () => {
    const { host, onChange } = mount(5);
    key(host, 'ArrowRight');
    expect(onChange).toHaveBeenLastCalledWith(6);
    key(host, 'ArrowLeft');
    expect(onChange).toHaveBeenLastCalledWith(4);
    key(host, 'Home');
    expect(onChange).toHaveBeenLastCalledWith(1);
    key(host, 'End');
    expect(onChange).toHaveBeenLastCalledWith(20);
    key(host, 'PageUp');
    expect(onChange).toHaveBeenLastCalledWith(14);
    key(host, 'PageDown');
    expect(onChange).toHaveBeenLastCalledWith(1);
  });

  it('does not exceed the range', () => {
    const a = mount(20);
    key(a.host, 'ArrowRight');
    expect(a.onChange).not.toHaveBeenCalled();
    const b = mount(1);
    key(b.host, 'ArrowLeft');
    expect(b.onChange).not.toHaveBeenCalled();
  });

  it('picks a level by clicking a star', () => {
    const { host, onChange } = mount(1);
    act(() => {
      host
        .querySelector<HTMLElement>('.level-star[data-level="12"]')!
        .dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });
    expect(onChange).toHaveBeenCalledWith(12);
  });
});
