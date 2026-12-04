/** Pure helpers for the mouse constellations in the sky: which stars are strung together, and how an edge fades. */
export interface Pt {
  x: number;
  y: number;
}

/** For each star, the indices of its k nearest other stars (the fixed neighbour graph). */
export function buildNeighbours(pts: Pt[], k: number): number[][] {
  return pts.map((p, i) =>
    pts
      .map((q, j) => ({ j, d: (p.x - q.x) ** 2 + (p.y - q.y) ** 2 }))
      .filter((o) => o.j !== i)
      .sort((a, b) => a.d - b.d)
      .slice(0, k)
      .map((o) => o.j),
  );
}

/** Edges from the `count` stars nearest the mouse (within `radius`) to their direct neighbours (1 hop). */
export function constellationEdges(
  pts: Pt[],
  nb: number[][],
  mouse: Pt,
  count: number,
  radius: number,
): [number, number][] {
  const near = pts
    .map((p, i) => ({ i, d: Math.hypot(p.x - mouse.x, p.y - mouse.y) }))
    .filter((o) => o.d <= radius)
    .sort((a, b) => a.d - b.d)
    .slice(0, count);
  const out: [number, number][] = [];
  const seen = new Set<string>();
  for (const { i } of near)
    for (const j of nb[i]!) {
      const key = i < j ? `${i}-${j}` : `${j}-${i}`;
      if (seen.has(key)) continue;
      seen.add(key);
      out.push([i, j]);
    }
  return out;
}

/** Peak opacity of a mouse string on most screens. */
export const STRING_ALPHA = 0.35;
/** On the Chakra page the strings are this share of that strength (almost invisible, so they do not fight the tree). */
export const CHAKRA_STRING_FACTOR = 0.15;

/** Opacity of a string whose fade is `v` (0-1, smoothstepped); `dim` is true on the Chakra page. */
export function stringAlpha(v: number, dim: boolean): number {
  return STRING_ALPHA * (dim ? CHAKRA_STRING_FACTOR : 1) * v * v * (3 - 2 * v);
}

/** Slow fade: about 1.5 s to light up, 2 s to fade out. */
export function stepFade(v: number, on: boolean, dt: number): number {
  return on ? Math.min(1, v + dt / 1.5) : Math.max(0, v - dt / 2);
}
