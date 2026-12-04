import { useCallback, useEffect, useRef, useState } from 'react';

export type GlowKind = 'damage' | 'heal';

/** How long the screen-edge glow lasts (matches the CSS animation in review.css). */
export const GLOW_MS = 600;

const reducedMotion = () =>
  typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * A short red (damage) or green (heal) glow around the screen edge. `flash(kind)` plays it; under reduced motion it
 * does nothing. Render `glow` once somewhere in the page. Shared so the HP field can reuse it.
 */
export function useScreenGlow() {
  const [state, setState] = useState<{ kind: GlowKind; n: number } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const flash = useCallback((kind: GlowKind) => {
    if (reducedMotion()) return;
    clearTimeout(timer.current);
    setState((s) => ({ kind, n: (s?.n ?? 0) + 1 }));
    timer.current = setTimeout(() => setState(null), GLOW_MS + 50);
  }, []);

  const glow = state ? (
    <div key={state.n} className="screen-glow" data-kind={state.kind} aria-hidden="true" />
  ) : null;
  return { flash, glow };
}
