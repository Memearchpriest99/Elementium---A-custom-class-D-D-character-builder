/** Tree view aspect (world units shown at zoom 1, see TreeSvg). */
export const TREE_ASPECT = 1040 / 860;

/**
 * Whether the profile dock should start open: only when the tree keeps at least 80% of its size beside it
 * (the dock takes a column on the right; the tree is fitted to what is left, never covered).
 */
export function dockFits(w: number, h: number, rem: number): boolean {
  const dock = Math.min(17 * rem, Math.max(12 * rem, 0.22 * w)) + 24;
  const treeH = h - 5.8 * rem; // HUD above, tools row below
  const without = Math.min(w, treeH * TREE_ASPECT);
  const withDock = Math.min(w - dock, treeH * TREE_ASPECT);
  return withDock >= 0.8 * without;
}
