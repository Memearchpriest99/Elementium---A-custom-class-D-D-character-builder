import { useEffect, useRef, useState } from 'react';
import { create } from 'zustand';
import { interceptWindowClose, quitApp } from '../platform/files';
import { useStore } from '../state/store';
import {
  exportCharacterPdf,
  exportCharacterSvg,
  loadCharacterFile,
  saveCharacterFile,
} from './fileActions';

// ---------------------------------------------------------------- unsaved changes

/** The action waiting for the "Save before leaving?" answer, or null when no question is open. */
const useLeave = create<{ pending: (() => void | Promise<void>) | null }>(() => ({
  pending: null,
}));

/**
 * Runs `go` now, or first asks to save when the character has changes not yet saved to a file (or always, with
 * `ask`, when `go` replaces a character that only lives in the autosave).
 */
export function leaveThen(go: () => void | Promise<void>, ask = false): void {
  if (!ask && !useStore.getState().dirty) {
    void go();
    return;
  }
  useLeave.setState({ pending: go });
}

/** The in-app "Save before leaving?" dialog: Save / Don't save / Cancel. */
export function SaveBeforeLeaving() {
  const pending = useLeave((s) => s.pending);
  useEffect(() => {
    if (!pending) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') useLeave.setState({ pending: null });
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, [pending]);
  if (!pending) return null;
  const close = () => useLeave.setState({ pending: null });
  return (
    <div className="modal-backdrop">
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="save-ask-title">
        <h2 id="save-ask-title">Save before leaving?</h2>
        <p>This character has changes that are not saved to a file yet.</p>
        <div className="modal-actions">
          <button
            className="primary"
            autoFocus
            onClick={async () => {
              // a cancelled save dialog keeps the question open
              if (!(await saveCharacterFile())) return;
              close();
              await pending();
            }}
          >
            Save
          </button>
          <button
            onClick={() => {
              close();
              void pending();
            }}
          >
            Don't save
          </button>
          <button onClick={close}>Cancel</button>
        </div>
      </div>
    </div>
  );
}

/** Closing the window (title bar, Alt+F4) asks the same question as Exit app. */
export function useCloseGuard(): void {
  useEffect(() => {
    let cancelled = false;
    let off: (() => void) | undefined;
    void interceptWindowClose(() => leaveThen(() => quitApp())).then((u) => {
      if (cancelled) u();
      else off = u;
    });
    return () => {
      cancelled = true;
      off?.();
    };
  }, []);
}

// ---------------------------------------------------------------- burger

/** A fixed top-left button that opens the menu for the build and play screens. */
export function BurgerMenu() {
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const setScreen = useStore((s) => s.setScreen);
  const resume = useStore((s) => s.resume);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    addEventListener('pointerdown', onDown);
    addEventListener('keydown', onKey);
    return () => {
      removeEventListener('pointerdown', onDown);
      removeEventListener('keydown', onKey);
    };
  }, [open]);

  // every item closes the menu first, so a question dialog is not hidden behind it
  const item = (label: string, act: () => void | Promise<void>) => (
    <button
      type="button"
      role="menuitem"
      onClick={() => {
        setOpen(false);
        void act();
      }}
    >
      {label}
    </button>
  );

  return (
    <div className="burger" ref={wrap}>
      <button
        type="button"
        className="burger-toggle"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        <span className="burger-bars" aria-hidden="true" />
        Menu
      </button>
      {open && (
        <div className="burger-menu" role="menu">
          {item('Main menu', () => leaveThen(() => setScreen('menu')))}
          {item('Save file', async () => {
            await saveCharacterFile();
          })}
          {item('Load another character', () =>
            leaveThen(async () => {
              if (await loadCharacterFile()) resume();
            }),
          )}
          {item('Export SVG', exportCharacterSvg)}
          {item('Export PDF', exportCharacterPdf)}
          {item('Exit app', () => leaveThen(() => quitApp()))}
        </div>
      )}
    </div>
  );
}
