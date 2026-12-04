// Test helpers to read and drive the scroll Dropdown the way tests used to drive a native select.
import { act } from 'react';

export type DdOption = { value: string; label: string; disabled: boolean };

/** The dropdown button inside `root` (a field label or section). */
export const ddButton = (root: Element): HTMLButtonElement =>
  root.querySelector<HTMLButtonElement>('button[role="combobox"]')!;
/** The open list is portalled to <body>, so find it through the button's aria-controls. */
const optionEls = (root: Element) => [
  ...(
    document.getElementById(ddButton(root).getAttribute('aria-controls') ?? '') ?? document.body
  ).querySelectorAll<HTMLElement>('[role="option"]'),
];
function withOpen<T>(root: Element, fn: () => T): T {
  const wasOpen = ddButton(root).getAttribute('aria-expanded') === 'true';
  if (!wasOpen) act(() => ddButton(root).click());
  const out = fn();
  if (!wasOpen && ddButton(root).getAttribute('aria-expanded') === 'true')
    act(() => ddButton(root).click());
  return out;
}
export const ddValue = (root: Element) => ddButton(root).dataset.value ?? '';
export const ddOptions = (root: Element): DdOption[] =>
  withOpen(root, () =>
    optionEls(root).map((o) => ({
      value: o.dataset.value ?? '',
      label: o.textContent ?? '',
      disabled: o.getAttribute('aria-disabled') === 'true',
    })),
  );
export const ddEnabled = (root: Element) =>
  ddOptions(root)
    .filter((o) => !o.disabled && o.value !== '')
    .map((o) => o.value);
/** Click the option with `value` (a disabled option does nothing, like the real control). */
export function ddChoose(root: Element, value: string) {
  const wasOpen = ddButton(root).getAttribute('aria-expanded') === 'true';
  if (!wasOpen) act(() => ddButton(root).click());
  const el = optionEls(root).find((o) => (o.dataset.value ?? '') === value);
  if (!el) throw new Error(`no option "${value}"`);
  act(() => el.click());
}
