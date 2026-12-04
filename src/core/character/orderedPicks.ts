/**
 * Sets one slot of an ordered pick list (Spirit beats, Weaver Deepening slots). The open slot (every earlier one filled)
 * takes its own index; a slot past the open one is refused (null); clearing (null) drops that slot and the later ones, so
 * no pick is left after a gap. The later slots' legality is makeLegal's job, not this helper's.
 */
export function setOrderedPick<T>(picks: readonly T[], index: number, value: T | null): T[] | null {
  if (index > picks.length) return null;
  if (value === null) return picks.slice(0, index);
  const next = picks.slice();
  next[index] = value;
  return next;
}
