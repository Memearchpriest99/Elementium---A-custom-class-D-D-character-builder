// @vitest-environment jsdom
// The leave flow (Save / Don't save / Cancel), the burger menu items, the close guard and the main menu, with the Tauri
// wrapper (src/platform/files) mocked so nothing touches a real dialog or window.
import { act, createElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { newCharacter } from '../core/character/character';
import { byText, click, mountNode, unmountAll } from '../testing/fixtures';

const files = vi.hoisted(() => ({
  saveFile: vi.fn<(...a: unknown[]) => Promise<boolean>>(async () => true),
  openTextFile: vi.fn<(...a: unknown[]) => Promise<string | null>>(async () => null),
  quitApp: vi.fn(async () => {}),
  interceptWindowClose: vi.fn<(cb: () => void) => Promise<() => void>>(async () => () => {}),
  toggleFullscreen: vi.fn(async () => {}),
}));
vi.mock('../platform/files', () => ({
  ...files,
  saveFilePath: async (...a: unknown[]) => ((await files.saveFile(...a)) ? 'C:\\x\\f.json' : null),
  openTextFilePath: async (...a: unknown[]) => {
    const text = await files.openTextFile(...a);
    return text === null ? null : { path: 'C:\\x\\f.json', text };
  },
  askYesNo: vi.fn(async () => true),
  writeBytes: vi.fn(async () => {}),
  JSON_FILE: { name: 'Elementium character', extensions: ['json'] },
  SVG_FILE: { name: 'SVG image', extensions: ['svg'] },
  PDF_FILE: { name: 'PDF document', extensions: ['pdf'] },
}));

import { useStore } from '../state/store';
import { BurgerMenu, SaveBeforeLeaving, leaveThen, useCloseGuard } from './BurgerMenu';
import { MainMenu } from './MainMenu';

const dialog = () => document.querySelector('[role="dialog"]');
const dialogButtons = () =>
  [...(dialog()?.querySelectorAll('button') ?? [])].map((b) => b.textContent);

function mountShell(...nodes: ReturnType<typeof createElement>[]) {
  return mountNode(createElement('div', null, ...nodes, createElement(SaveBeforeLeaving)));
}
const clickAsync = async (el: Element | undefined) => {
  if (!el) throw new Error('element not found');
  await act(async () => {
    (el as HTMLElement).click();
  });
};
const dirty = (name = 'Lio') => useStore.getState().update((x) => ({ ...x, name }));

beforeEach(() => {
  localStorage.clear();
  vi.clearAllMocks();
  files.saveFile.mockResolvedValue(true);
  files.openTextFile.mockResolvedValue(null);
  files.interceptWindowClose.mockResolvedValue(() => {});
  useStore.getState().reset(newCharacter());
  useStore.getState().setScreen('build');
});
afterEach(() => {
  // a question left open by a test would leak into the next one (it lives in a module-level store)
  act(() => {
    dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
  });
  unmountAll();
});

describe('leaveThen and the save question', () => {
  it('runs at once when nothing is unsaved, with no dialog', () => {
    mountShell();
    const go = vi.fn();
    act(() => leaveThen(go));
    expect(go).toHaveBeenCalledOnce();
    expect(dialog()).toBeNull();
  });

  it("asks Save / Don't save / Cancel when the character has unsaved changes", () => {
    mountShell();
    dirty();
    const go = vi.fn();
    act(() => leaveThen(go));
    expect(go).not.toHaveBeenCalled();
    expect(dialogButtons()).toEqual(['Save', "Don't save", 'Cancel']);
  });

  it('asks even when clean if `ask` is set', () => {
    mountShell();
    const go = vi.fn();
    act(() => leaveThen(go, true));
    expect(go).not.toHaveBeenCalled();
    expect(dialog()).not.toBeNull();
  });

  it('Cancel closes the question and leaves state and the action untouched', async () => {
    mountShell();
    dirty();
    const go = vi.fn();
    act(() => leaveThen(go));
    await clickAsync(byText(document, 'button', 'Cancel'));
    expect(dialog()).toBeNull();
    expect(go).not.toHaveBeenCalled();
    expect(files.saveFile).not.toHaveBeenCalled();
    expect(useStore.getState().dirty).toBe(true);
    expect(useStore.getState().character.name).toBe('Lio');
  });

  it('Escape cancels the question', () => {
    mountShell();
    const go = vi.fn();
    act(() => leaveThen(go, true));
    act(() => {
      dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    });
    expect(dialog()).toBeNull();
    expect(go).not.toHaveBeenCalled();
  });

  it("Don't save runs the action without saving, and stays dirty", async () => {
    mountShell();
    dirty();
    const go = vi.fn();
    act(() => leaveThen(go));
    await clickAsync(byText(document, 'button', "Don't save"));
    expect(go).toHaveBeenCalledOnce();
    expect(files.saveFile).not.toHaveBeenCalled();
    expect(useStore.getState().dirty).toBe(true);
    expect(dialog()).toBeNull();
  });

  it('Save writes the file, marks the character saved and then runs the action', async () => {
    mountShell();
    dirty();
    const go = vi.fn();
    act(() => leaveThen(go));
    await clickAsync(byText(document, 'button', 'Save'));
    expect(files.saveFile).toHaveBeenCalledOnce();
    const [name, data] = files.saveFile.mock.calls[0] as unknown as [string, string];
    expect(name).toBe('Lio.json');
    expect(JSON.parse(data).name).toBe('Lio');
    expect(useStore.getState().dirty).toBe(false);
    expect(go).toHaveBeenCalledOnce();
    expect(dialog()).toBeNull();
  });

  it('a cancelled save dialog keeps the question open and does not leave', async () => {
    mountShell();
    dirty();
    files.saveFile.mockResolvedValue(false);
    const go = vi.fn();
    act(() => leaveThen(go));
    await clickAsync(byText(document, 'button', 'Save'));
    expect(go).not.toHaveBeenCalled();
    expect(dialog()).not.toBeNull();
    expect(useStore.getState().dirty).toBe(true);
  });
});

describe('BurgerMenu', () => {
  const open = (host: HTMLElement) => click(host.querySelector('.burger-toggle'));
  const items = () => [...document.querySelectorAll('[role="menuitem"]')].map((e) => e.textContent);
  const item = (label: string) => byText(document, '[role="menuitem"]', label);

  it('is closed until toggled, then lists every action', () => {
    const host = mountShell(createElement(BurgerMenu));
    expect(host.querySelector('[role="menu"]')).toBeNull();
    open(host);
    expect(host.querySelector('.burger-toggle')?.getAttribute('aria-expanded')).toBe('true');
    expect(items()).toEqual([
      'Main menu',
      'Save file',
      'Load another character',
      'Export SVG',
      'Export PDF',
      'Exit app',
    ]);
  });

  it('closes on Escape and on a press outside', () => {
    const host = mountShell(createElement(BurgerMenu));
    open(host);
    act(() => {
      dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    });
    expect(host.querySelector('[role="menu"]')).toBeNull();
    open(host);
    act(() => {
      document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    });
    expect(host.querySelector('[role="menu"]')).toBeNull();
  });

  it('Main menu goes straight back when clean, and asks first when dirty', async () => {
    const host = mountShell(createElement(BurgerMenu));
    open(host);
    await clickAsync(item('Main menu'));
    expect(useStore.getState().screen).toBe('menu');
    expect(host.querySelector('[role="menu"]')).toBeNull();

    useStore.getState().setScreen('build');
    dirty();
    open(host);
    await clickAsync(item('Main menu'));
    expect(useStore.getState().screen).toBe('build');
    expect(dialog()).not.toBeNull();
    await clickAsync(byText(document, 'button', "Don't save"));
    expect(useStore.getState().screen).toBe('menu');
  });

  it('Save file saves through the platform wrapper and clears the dirty flag', async () => {
    const host = mountShell(createElement(BurgerMenu));
    dirty('Mei Lin');
    open(host);
    await clickAsync(item('Save file'));
    expect(files.saveFile.mock.calls[0]?.[0]).toBe('Mei_Lin.json');
    expect(useStore.getState().dirty).toBe(false);
  });

  it('Save file with a cancelled dialog keeps the character dirty', async () => {
    const host = mountShell(createElement(BurgerMenu));
    dirty();
    files.saveFile.mockResolvedValue(false);
    open(host);
    await clickAsync(item('Save file'));
    expect(useStore.getState().dirty).toBe(true);
  });

  it('Load another character opens a file, replaces the character and resumes', async () => {
    const host = mountShell(createElement(BurgerMenu));
    files.openTextFile.mockResolvedValue(JSON.stringify(newCharacter({ name: 'Loaded' })));
    open(host);
    await clickAsync(item('Load another character'));
    expect(files.openTextFile).toHaveBeenCalledOnce();
    expect(useStore.getState().character.name).toBe('Loaded');
    // the loaded character is incomplete, so resume opens the builder
    expect(useStore.getState().screen).toBe('build');
  });

  it('Load another character on a cancelled file dialog changes nothing', async () => {
    const host = mountShell(createElement(BurgerMenu));
    useStore.getState().setScreen('play');
    open(host);
    await clickAsync(item('Load another character'));
    expect(useStore.getState().screen).toBe('play');
  });

  it('Export SVG saves the print-theme tree as an .svg file', async () => {
    const host = mountShell(createElement(BurgerMenu));
    dirty();
    open(host);
    await clickAsync(item('Export SVG'));
    const [name, data] = files.saveFile.mock.calls[0] as unknown as [string, string];
    expect(name).toBe('Lio-tree.svg');
    expect(data).toContain('<svg');
  });

  it('Export PDF reports a failure on the status line instead of throwing', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        throw new Error('offline');
      }),
    );
    try {
      const host = mountShell(createElement(BurgerMenu));
      open(host);
      await clickAsync(item('Export PDF'));
      expect(useStore.getState().message).toContain('PDF export failed');
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('Exit app quits at once when clean, and only after the answer when dirty', async () => {
    const host = mountShell(createElement(BurgerMenu));
    open(host);
    await clickAsync(item('Exit app'));
    expect(files.quitApp).toHaveBeenCalledOnce();

    files.quitApp.mockClear();
    dirty();
    open(host);
    await clickAsync(item('Exit app'));
    expect(files.quitApp).not.toHaveBeenCalled();
    await clickAsync(byText(document, 'button', 'Cancel'));
    expect(files.quitApp).not.toHaveBeenCalled();
    open(host);
    await clickAsync(item('Exit app'));
    await clickAsync(byText(document, 'button', "Don't save"));
    expect(files.quitApp).toHaveBeenCalledOnce();
  });
});

describe('window close guard', () => {
  function Guard() {
    useCloseGuard();
    return null;
  }

  it('registers a close interceptor that asks to save through the same question as Exit', async () => {
    mountShell(createElement(Guard));
    await act(async () => {});
    expect(files.interceptWindowClose).toHaveBeenCalledOnce();
    const onClose = files.interceptWindowClose.mock.calls[0]![0];

    await act(async () => onClose());
    expect(files.quitApp).toHaveBeenCalledOnce();

    files.quitApp.mockClear();
    dirty();
    await act(async () => onClose());
    expect(files.quitApp).not.toHaveBeenCalled();
    expect(dialog()).not.toBeNull();
  });

  it('drops the interceptor again when unmounted', async () => {
    const off = vi.fn();
    files.interceptWindowClose.mockResolvedValue(off);
    mountShell(createElement(Guard));
    await act(async () => {});
    unmountAll();
    expect(off).toHaveBeenCalledOnce();
  });
});

describe('MainMenu', () => {
  const labels = (host: HTMLElement) =>
    [...host.querySelectorAll('button')].map((b) => b.textContent);

  it('offers Continue only when the autosaved character is not a blank one', () => {
    const blank = mountShell(createElement(MainMenu));
    expect(labels(blank)).toEqual(['New character', 'Load character', 'Exit app']);
    unmountAll();
    dirty('Aria');
    const host = mountShell(createElement(MainMenu));
    expect(labels(host)).toEqual(['Continue Aria', 'New character', 'Load character', 'Exit app']);
  });

  describe('button glow', () => {
    const glowing = (host: HTMLElement) =>
      [...host.querySelectorAll('button.glow')].map((b) => b.textContent);
    const over = (el: Element | undefined, type: 'mouseover' | 'mouseout') =>
      act(() => {
        el?.dispatchEvent(new MouseEvent(type, { bubbles: true }));
      });

    it('defaults to New character when nothing is saved, and follows the hover', () => {
      const host = mountShell(createElement(MainMenu));
      expect(glowing(host)).toEqual(['New character']);
      const load = byText(host, 'button', 'Load character');
      over(load, 'mouseover');
      expect(glowing(host)).toEqual(['Load character']);
      over(load, 'mouseout');
      expect(glowing(host)).toEqual(['New character']);
    });

    it('defaults to Continue when a character is saved, and follows the hover', () => {
      dirty('Aria');
      const host = mountShell(createElement(MainMenu));
      expect(glowing(host)).toEqual(['Continue Aria']);
      const fresh = byText(host, 'button', 'New character');
      over(fresh, 'mouseover');
      expect(glowing(host)).toEqual(['New character']);
      over(fresh, 'mouseout');
      expect(glowing(host)).toEqual(['Continue Aria']);
    });
  });

  it('New character starts straight away from a blank character', async () => {
    useStore.getState().setScreen('menu');
    const host = mountShell(createElement(MainMenu));
    await clickAsync(byText(host, 'button', 'New character'));
    expect(useStore.getState().screen).toBe('build');
    expect(dialog()).toBeNull();
  });

  it('New character asks before replacing an existing character, and Cancel keeps it', async () => {
    dirty('Aria');
    useStore.getState().markSaved();
    useStore.getState().setScreen('menu');
    const host = mountShell(createElement(MainMenu));
    await clickAsync(byText(host, 'button', 'New character'));
    expect(dialog()).not.toBeNull();
    await clickAsync(byText(document, 'button', 'Cancel'));
    expect(useStore.getState().character.name).toBe('Aria');
    expect(useStore.getState().screen).toBe('menu');

    await clickAsync(byText(host, 'button', 'New character'));
    await clickAsync(byText(document, 'button', "Don't save"));
    expect(useStore.getState().character.name).toBe('');
    expect(useStore.getState().screen).toBe('build');
  });

  it('Continue resumes the autosaved character', async () => {
    dirty('Aria');
    useStore.getState().setScreen('menu');
    const host = mountShell(createElement(MainMenu));
    await clickAsync(byText(host, 'button', 'Continue Aria'));
    expect(useStore.getState().screen).toBe('build');
  });

  it('Exit app quits through the platform wrapper', async () => {
    const host = mountShell(createElement(MainMenu));
    await clickAsync(byText(host, 'button', 'Exit app'));
    expect(files.quitApp).toHaveBeenCalledOnce();
  });

  it('shows a status message and dismisses it on click', () => {
    useStore.getState().notify('Could not load that file');
    const host = mountShell(createElement(MainMenu));
    const msg = host.querySelector('.main-menu-msg')!;
    expect(msg.textContent).toBe('Could not load that file');
    click(msg);
    expect(host.querySelector('.main-menu-msg')).toBeNull();
  });
});
