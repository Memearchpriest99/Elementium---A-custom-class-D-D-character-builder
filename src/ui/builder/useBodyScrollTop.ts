import { useLayoutEffect, useRef, type RefObject } from 'react';

/** Scrolls the page (the only scroller besides the tree canvas) to the top or the bottom. */
export function scrollPageTo(where: 'top' | 'bottom') {
  const top = where === 'top' ? 0 : document.documentElement.scrollHeight;
  if (typeof window.scrollTo === 'function') window.scrollTo(0, top);
}

/** Scrolls the page back to the top whenever `key` (a sub-page) changes; not on first mount. */
export function useBodyScrollTop(_ref: RefObject<HTMLElement | null>, key: string | number) {
  const first = useRef(true);
  useLayoutEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    scrollPageTo('top');
  }, [key]);
}
