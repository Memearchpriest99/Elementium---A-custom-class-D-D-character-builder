/**
 * Hit point bookkeeping for the play page. `currentHp` is stored as null while the character is at full hit points, so a
 * level up raises the maximum without any stored number going stale.
 */
export interface HpState {
  max: number;
  currentHp: number | null;
  tempHp: number;
}

/** The current hit points, clamped to 0..max. */
export function currentOf({ max, currentHp }: HpState): number {
  return Math.min(max, Math.max(0, currentHp ?? max));
}

/** Stored form of a current value: null when it is full. */
const store = (max: number, value: number): number | null => (value >= max ? null : value);

/** Damage takes temporary hit points first; the rest comes off the current hit points (not below 0). */
export function damage(hp: HpState, amount: number): Pick<HpState, 'currentHp' | 'tempHp'> {
  const n = Math.max(0, Math.floor(amount));
  const absorbed = Math.min(hp.tempHp, n);
  const rest = n - absorbed;
  return {
    tempHp: hp.tempHp - absorbed,
    currentHp: store(hp.max, Math.max(0, currentOf(hp) - rest)),
  };
}

/** Healing raises the current hit points, never above the maximum. */
export function heal(hp: HpState, amount: number): Pick<HpState, 'currentHp'> {
  const n = Math.max(0, Math.floor(amount));
  return { currentHp: store(hp.max, Math.min(hp.max, currentOf(hp) + n)) };
}

/** Typed current hit points: clamped to 0..max (non-numbers become 0); temporary hit points are untouched. */
export function setCurrent(hp: HpState, value: number): Pick<HpState, 'currentHp'> {
  const v = Number.isFinite(value) ? Math.floor(value) : 0;
  return { currentHp: store(hp.max, Math.min(hp.max, Math.max(0, v))) };
}

/** Temporary hit points do not stack: a new value replaces the old one, never below 0. */
export const setTemp = (value: number): number => Math.max(0, Math.floor(value) || 0);

/** Scales (w, h) down so the longer side is at most `max`; never enlarges. */
export function fitSize(w: number, h: number, max: number): { w: number; h: number } {
  const k = Math.min(1, max / Math.max(w, h, 1));
  return { w: Math.max(1, Math.round(w * k)), h: Math.max(1, Math.round(h * k)) };
}
