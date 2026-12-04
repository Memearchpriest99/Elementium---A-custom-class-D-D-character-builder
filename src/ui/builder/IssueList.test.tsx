// @vitest-environment jsdom
// The footer problem list shows at most 3 lines, then a "+N more" toggle.
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, describe, expect, it } from 'vitest';
import { IssueList } from './IssueList';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const roots: Root[] = [];
function mount(n: number) {
  const host = document.createElement('div');
  document.body.append(host);
  const root = createRoot(host);
  roots.push(root);
  const issues = Array.from({ length: n }, (_, i) => ({ message: `problem ${i + 1}` }));
  act(() => {
    root.render(createElement(IssueList, { issues }));
  });
  return host;
}
afterEach(() => {
  act(() => {
    roots.splice(0).forEach((r) => r.unmount());
  });
  document.body.innerHTML = '';
});

const lines = (h: HTMLElement) => h.querySelectorAll('ul.issues li').length;

describe('IssueList', () => {
  it('renders nothing without problems', () => {
    expect(mount(0).querySelector('ul.issues')).toBeNull();
  });

  it('shows 3 problems as they are, with no toggle', () => {
    const h = mount(3);
    expect(lines(h)).toBe(3);
    expect(h.querySelector('button')).toBeNull();
  });

  it('caps at 3 lines with a "+N more" toggle that expands and collapses', () => {
    const h = mount(7);
    expect(lines(h)).toBe(3);
    const toggle = h.querySelector('button')!;
    expect(toggle.textContent).toBe('+4 more');
    act(() => toggle.click());
    expect(lines(h)).toBe(7);
    expect(h.querySelector('button')!.textContent).toBe('Show fewer');
    act(() => h.querySelector('button')!.click());
    expect(lines(h)).toBe(3);
  });
});
