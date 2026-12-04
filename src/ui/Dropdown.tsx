import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { placeList } from './dropdownPlacement';

export type DropdownOption<T extends string> = { value: T; label: string; disabled?: boolean };

/** Custom scroll-framed dropdown replacing native selects (docs/visual-theme.md): WAI-ARIA select-only combobox.
 *  Keys: Enter/Space/ArrowDown/ArrowUp open; arrows, Home, End move (skipping disabled); Enter selects; Escape closes. */
export function Dropdown<T extends string>({
  value,
  onChange,
  options,
  placeholder,
  ariaLabel,
  locked,
}: {
  value: T | '';
  onChange: (v: T) => void;
  options: DropdownOption<T>[];
  placeholder?: string;
  ariaLabel?: string;
  /** a fixed value: shown greyed, not openable */
  locked?: boolean;
}) {
  const id = useId();
  const root = useRef<HTMLSpanElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const all: DropdownOption<T | ''>[] =
    placeholder !== undefined ? [{ value: '', label: placeholder }, ...options] : options;
  const selected = all.findIndex((o) => o.value === value);
  const [active, setActive] = useState(Math.max(selected, 0));
  const at = (i: number) => all[i]!;
  const optId = (i: number) => `${id}-o${i}`;

  useEffect(() => {
    if (!open) return;
    const away = (e: MouseEvent) => {
      const t = e.target as Node;
      if (!root.current?.contains(t) && !listRef.current?.contains(t)) setOpen(false);
    };
    document.addEventListener('mousedown', away);
    return () => document.removeEventListener('mousedown', away);
  }, [open]);
  useEffect(() => {
    if (open) document.getElementById(optId(active))?.scrollIntoView?.({ block: 'nearest' });
  });

  /** The list is portalled to <body> (never clipped or covered by a box) and placed from the button's rect. */
  useLayoutEffect(() => {
    const list = listRef.current;
    const b = btnRef.current;
    if (!open || !list || !b) return;
    const place = () => {
      list.style.columnCount = '1';
      list.style.width = '';
      const r = b.getBoundingClientRect();
      const p = placeList(
        r,
        { height: list.offsetHeight, width: list.scrollWidth },
        { width: window.innerWidth, height: window.innerHeight },
      );
      Object.assign(list.style, {
        top: `${p.top}px`,
        left: `${p.left}px`,
        width: `${p.width}px`,
        columnCount: String(p.columns),
        visibility: 'visible',
      });
    };
    place();
    const close = () => setOpen(false);
    window.addEventListener('resize', close);
    window.addEventListener('scroll', place, true);
    return () => {
      window.removeEventListener('resize', close);
      window.removeEventListener('scroll', place, true);
    };
  }, [open]);

  const show = () => {
    setActive(
      selected >= 0 && !at(selected).disabled
        ? selected
        : Math.max(
            all.findIndex((o) => !o.disabled),
            0,
          ),
    );
    setOpen(true);
  };
  const move = (from: number, step: 1 | -1) => {
    for (let i = from + step; i >= 0 && i < all.length; i += step) if (!at(i).disabled) return i;
    return from;
  };
  const pick = (i: number) => {
    if (at(i).disabled) return;
    setOpen(false);
    btnRef.current?.focus();
    onChange(at(i).value as T);
  };
  const onKey = (e: React.KeyboardEvent) => {
    const k = e.key;
    if (!open) {
      if (['Enter', ' ', 'ArrowDown', 'ArrowUp'].includes(k)) {
        e.preventDefault();
        show();
      }
      return;
    }
    if (k === 'ArrowDown') setActive(move(active, 1));
    else if (k === 'ArrowUp') setActive(move(active, -1));
    else if (k === 'Home') setActive(move(-1, 1));
    else if (k === 'End') setActive(move(all.length, -1));
    else if (k === 'Enter' || k === ' ') pick(active);
    else if (k === 'Escape') setOpen(false);
    else if (k === 'Tab') setOpen(false);
    else return;
    if (k !== 'Tab') e.preventDefault();
  };

  return (
    <span className={`dropdown${locked ? ' dropdown--locked' : ''}`} ref={root}>
      <button
        ref={btnRef}
        type="button"
        className="dropdown-btn scroll-frame scroll-frame--hover"
        role="combobox"
        data-value={value}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={`${id}-list`}
        aria-activedescendant={open ? optId(active) : undefined}
        aria-label={ariaLabel}
        disabled={locked}
        onClick={() => (open ? setOpen(false) : show())}
        onKeyDown={onKey}
      >
        <span>{selected >= 0 ? at(selected).label : (placeholder ?? '')}</span>
        <span aria-hidden="true">▾</span>
      </button>
      {open &&
        createPortal(
          <div
            ref={listRef}
            style={{ visibility: 'hidden' }}
            id={`${id}-list`}
            role="listbox"
            className="dropdown-list scroll-frame"
          >
            {all.map((o, i) => (
              <div
                key={o.value}
                id={optId(i)}
                role="option"
                data-value={o.value}
                aria-selected={i === selected}
                aria-disabled={o.disabled || undefined}
                className={`dropdown-opt${i === active ? ' active' : ''}`}
                onMouseEnter={() => !o.disabled && setActive(i)}
                onClick={() => pick(i)}
              >
                {o.label}
              </div>
            ))}
          </div>,
          document.body,
        )}
    </span>
  );
}
