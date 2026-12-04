// @vitest-environment jsdom
// The scroll Dropdown: selection, ARIA roles and the keyboard (open, arrows, Enter, Escape).
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { Dropdown } from './Dropdown';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const roots: Root[] = [];
afterEach(() => {
  act(() => roots.splice(0).forEach((r) => r.unmount()));
  document.body.innerHTML = '';
});
const options = [
  { value: 'a', label: 'Alpha' },
  { value: 'b', label: 'Beta', disabled: true },
  { value: 'c', label: 'Gamma' },
];
function mount(onChange = vi.fn(), value = 'a') {
  const host = document.createElement('div');
  document.body.append(host);
  const root = createRoot(host);
  roots.push(root);
  act(() =>
    root.render(
      createElement(Dropdown<string>, { value, options, onChange, placeholder: 'Pick…' }),
    ),
  );
  return { host, onChange };
}
const btn = () => document.querySelector('button[role="combobox"]') as HTMLButtonElement;
const key = (k: string) =>
  act(() => {
    btn().dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true }));
  });

describe('Dropdown', () => {
  it('has combobox and listbox roles and shows the selected label', () => {
    mount();
    expect(btn().textContent).toContain('Alpha');
    expect(btn().getAttribute('aria-expanded')).toBe('false');
    act(() => btn().click());
    expect(btn().getAttribute('aria-expanded')).toBe('true');
    const list = document.querySelector('[role="listbox"]')!;
    expect(list.classList.contains('scroll-frame')).toBe(true);
    const opts = [...list.querySelectorAll('[role="option"]')];
    expect(opts.map((o) => o.textContent)).toEqual(['Pick…', 'Alpha', 'Beta', 'Gamma']);
    expect(opts[1]!.getAttribute('aria-selected')).toBe('true');
    expect(opts[2]!.getAttribute('aria-disabled')).toBe('true');
  });
  it('selects by click', () => {
    const { onChange } = mount();
    act(() => btn().click());
    act(() => (document.querySelectorAll('[role="option"]')[3] as HTMLElement).click());
    expect(onChange).toHaveBeenCalledWith('c');
    expect(document.querySelector('[role="listbox"]')).toBeNull();
  });
  it('does not select a disabled option', () => {
    const { onChange } = mount();
    act(() => btn().click());
    act(() => (document.querySelectorAll('[role="option"]')[2] as HTMLElement).click());
    expect(onChange).not.toHaveBeenCalled();
  });
  it('opens with the keyboard, arrows skip disabled, Enter selects', () => {
    const { onChange } = mount();
    key('ArrowDown');
    expect(document.querySelector('[role="listbox"]')).not.toBeNull();
    key('ArrowDown'); // Alpha -> Gamma (Beta disabled)
    expect(btn().getAttribute('aria-activedescendant')).toBe(
      document.querySelectorAll('[role="option"]')[3]!.id,
    );
    key('Enter');
    expect(onChange).toHaveBeenCalledWith('c');
    expect(document.querySelector('[role="listbox"]')).toBeNull();
  });
  it('Escape closes without selecting', () => {
    const { onChange } = mount();
    key('Enter');
    expect(document.querySelector('[role="listbox"]')).not.toBeNull();
    key('Escape');
    expect(document.querySelector('[role="listbox"]')).toBeNull();
    expect(onChange).not.toHaveBeenCalled();
  });
  it('renders the list outside the surrounding box (portal to body)', () => {
    const { host } = mount();
    act(() => btn().click());
    const list = document.querySelector('[role="listbox"]')!;
    expect(host.contains(list)).toBe(false);
    expect(list.parentElement).toBe(document.body);
  });
  it('click, Enter and Space pick closes the list and returns focus to the button', () => {
    mount();
    const closed = () => document.querySelector('[role="listbox"]') === null;
    act(() => btn().click());
    act(() => (document.querySelectorAll('[role="option"]')[3] as HTMLElement).click());
    expect(closed()).toBe(true);
    expect(document.activeElement).toBe(btn());
    for (const k of ['Enter', ' ']) {
      (document.activeElement as HTMLElement).blur();
      key('ArrowDown');
      key(k);
      expect(closed()).toBe(true);
      expect(document.activeElement).toBe(btn());
    }
  });
  it('has no inner scrolling', () => {
    const css = readFileSync('src/ui/scrollFrame.css', 'utf8');
    const block = /\.dropdown-list \{[^}]*\}/.exec(css)![0];
    expect(block).not.toMatch(/overflow/);
    expect(block).not.toMatch(/max-height/);
  });
  it('the builder has no native select', () => {
    const walk = (d: string): string[] =>
      readdirSync(d).flatMap((f) => {
        const p = join(d, f);
        return statSync(p).isDirectory()
          ? walk(p)
          : /\.tsx$/.test(f) && !/\.test\./.test(f)
            ? [p]
            : [];
      });
    for (const f of walk('src/ui/builder'))
      expect(readFileSync(f, 'utf8'), f).not.toMatch(/<select[\s>]/);
  });
});
