import {
  EL_NAME,
  ELEMENTS,
  INNER_REQ_N,
  MAX_LEVEL,
  WEAVER_RING_LEVEL,
  type Element,
  type Calling,
} from './config';
import type { Tree, TreeNode } from './buildTree';

/** The slice of a character the tree rules care about. */
export interface TreeState {
  level: number;
  calling: Calling;
  el1: Element;
  el2: Element;
  taken: string[];
}

/** Level 1 grants no chakra points; level 2 grants 2; then +1 per level (baseline total = level). */
export const basePoints = (level: number) => (level <= 1 ? 0 : level);
/** Master +1 at every even level, Spirit +1 every third level. */
export const callingBonus = (level: number, calling: Calling) =>
  calling === 'master' ? Math.floor(level / 2) : calling === 'spirit' ? Math.floor(level / 3) : 0;
export const pool = (s: Pick<TreeState, 'level' | 'calling'>) =>
  basePoints(s.level) + callingBonus(s.level, s.calling);

export const spentOf = (list: string[]) => list.filter((id) => id !== 'start').length;
export const innerOf = (T: Tree, list: string[]) =>
  list.filter((id) => id !== 'start' && T.byId.get(id)!.band === 'inner').length;

const neighbours = (n: TreeNode, calling: Calling) =>
  calling === 'weaver' ? [...n.edges, ...n.weaver] : [...n.edges];

/** A Master's element is fixed at creation; never derived from the first element-clump node taken. */
export const committedOf = (s: TreeState): Element | null =>
  s.calling === 'master' ? s.el1 : null;

/** Reason `n` cannot be taken given `list` already taken, or null if it can. */
export function whyNot(T: Tree, s: TreeState, n: TreeNode, list: string[]): string | null {
  const set = new Set(list);
  if (set.has(n.id) || n.kind === 'start') return null;
  if (!set.has('start')) return 'Take the origin star first';
  const viaEdge = [...n.edges].some((id) => set.has(id));
  const viaWeaver = [...n.weaver].some((id) => set.has(id));
  if (!viaEdge && !viaWeaver) return 'Not connected to your constellation';
  if (!viaEdge && s.calling !== 'weaver') return 'Only a Weaver can cross this connection';
  const el = n.sector !== null ? ELEMENTS[n.sector]! : null;
  if (n.band === 'element') {
    if (s.calling !== 'master' && s.calling !== 'spirit')
      return 'Element clumps are open only to Masters and Spirits';
    if (s.calling === 'master') {
      if (el === 'light' || el === 'dark') return 'Light and Dark are closed to Masters';
      const c = committedOf(s);
      if (c && c !== el) return `You are committed to ${EL_NAME[c]}`;
    }
    if (s.calling === 'spirit' && el !== 'light' && el !== 'dark')
      return 'Spirits may enter only the Light and Dark clumps';
  }
  if (n.band === 'ring') {
    if (s.calling === 'weaver') {
      if (s.level < WEAVER_RING_LEVEL)
        return `Weavers reach the Boundary at level ${WEAVER_RING_LEVEL}`;
      if (el !== s.el1 && el !== s.el2) {
        return `Only your own elements' Boundary wedges (${EL_NAME[s.el1]}, ${EL_NAME[s.el2]}) are open to a Weaver`;
      }
    }
  }
  if (n.band !== 'inner' && innerOf(T, list) < INNER_REQ_N) {
    return `Requires ${INNER_REQ_N} inner stars (you have ${innerOf(T, list)})`;
  }
  if (spentOf(list) >= pool(s)) return 'No chakra points left';
  return null;
}

/** Reason `id` cannot be removed from the current build, or null if it can. */
export function whyNotRemove(T: Tree, s: TreeState, id: string): string | null {
  if (id === 'start') return s.taken.length > 1 ? 'The origin can only be removed last' : null;
  const rest = s.taken.filter((x) => x !== id);
  const set = new Set(rest),
    seen = new Set(['start']),
    stack = ['start'];
  while (stack.length) {
    for (const m of neighbours(T.byId.get(stack.pop()!)!, s.calling)) {
      if (set.has(m) && !seen.has(m)) {
        seen.add(m);
        stack.push(m);
      }
    }
  }
  if (seen.size < rest.length) {
    const k = rest.length - seen.size;
    return `Removing this would disconnect ${k} star${k > 1 ? 's' : ''}`;
  }
  if (rest.some((x) => T.byId.get(x)!.band !== 'inner') && innerOf(T, rest) < INNER_REQ_N) {
    return `Your outer stars need ${INNER_REQ_N} inner stars`;
  }
  return null;
}

/**
 * Replays the build in order, keeping whatever is still legal (repeating so a node whose support
 * was taken later is still kept). Returns the surviving and dropped ids.
 */
export function revalidate(T: Tree, s: TreeState): { taken: string[]; dropped: string[] } {
  const order = s.taken.slice(),
    kept: string[] = [];
  let progress = true;
  while (progress) {
    progress = false;
    for (const id of order) {
      if (kept.includes(id)) continue;
      const ok = id === 'start' ? kept.length === 0 : whyNot(T, s, T.byId.get(id)!, kept) === null;
      if (ok) {
        kept.push(id);
        progress = true;
        break;
      }
    }
  }
  return {
    taken: order.filter((id) => kept.includes(id)),
    dropped: order.filter((id) => !kept.includes(id)),
  };
}

export const clampLevel = (n: number) => Math.min(MAX_LEVEL, Math.max(1, Math.round(n) || 1));

/** Lowering the level removes the most recently taken nodes until spent points fit the pool. */
export function trimToPool(s: TreeState): string[] {
  const taken = s.taken.slice();
  while (spentOf(taken) > pool(s)) taken.pop();
  return taken;
}
