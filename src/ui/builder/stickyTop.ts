import { useLayoutEffect, useRef } from 'react';

/** Gap kept above a pinned card. */
export const STICKY_GAP = 8;
/** Strip kept free at the bottom of the window for the floating Back/Next buttons. */
export const STICKY_BOTTOM_RESERVE = 72;

/**
 * The `top` for a sticky card: a small gap when the card fits the window, otherwise negative, so the card pins
 * only once its bottom edge is in view and a card taller than the window scrolls with the page instead of being cut off.
 */
export function stickyTop(viewportHeight: number, cardHeight: number): number {
  return Math.min(STICKY_GAP, viewportHeight - cardHeight - STICKY_BOTTOM_RESERVE);
}

/** Keeps the `--sticky-top` CSS variable of the returned element's ref current (use `top: var(--sticky-top)`). */
export function useStickyTop<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () =>
      el.style.setProperty('--sticky-top', `${stickyTop(window.innerHeight, el.offsetHeight)}px`);
    update();
    window.addEventListener('resize', update);
    const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(update);
    ro?.observe(el);
    return () => {
      window.removeEventListener('resize', update);
      ro?.disconnect();
    };
  }, []);
  return ref;
}
