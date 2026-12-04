import { buildTree, type Tree } from '../../../core/buildTree';
import { ELEMENTS, type Element, type Calling } from '../../../core/config';
import { pool, whyNot } from '../../../core/rules';
import type { Axis6 } from '../axes';
import { NODE_AXES } from './nodeTable';

/**
 * `buildPath`: a documented greedy tree path (docs/sim-findings/v2-elementium.md, "Tree paths"). Goal-walk algorithm:
 *  1. the five inner nodes the outer band needs, taken by role (`INNER_BY_ROLE`), start node first;
 *  2. the specialty clump of the first element: its entrance diamond (reached by the shortest path through the inner band),
 *     its four best nodes, its exit diamond;
 *  3. the Boundary wedge(s) of the element(s): all four nodes (a Weaver only from level 15, so only late in the path);
 *  4. the element's mastery clump (Master, Spirit), best nodes first;
 *  5. the rest of the specialty clump, then more inner nodes.
 * "Best" is `nodeScore`: how many of the role's axes the node moves (`nodeAxes.json`) weighted by how direct the effect is.
 * Every goal is reached by a breadth-first shortest path from the nodes already taken, each appended node must be legal under
 * the real `whyNot` for the level at which that point is first affordable; a goal that is not yet legal is retried at the end.
 * Any prefix of the result is therefore a legal build at the level whose pool it fills.
 */
let tree: Tree | undefined;
export const theTree = () => (tree ??= buildTree());

export type Role =
  'damage' | 'survivability' | 'support' | 'control' | 'mobility' | 'utility' | 'balanced';

const INNER_BY_ROLE: Record<Role, string[]> = {
  damage: [
    'inner-r1-00',
    'inner-r2-03',
    'inner-r2-04',
    'inner-r1-01',
    'inner-r2-06',
    'inner-r1-03',
    'inner-r2-08',
  ],
  survivability: [
    'inner-r1-01',
    'inner-r1-03',
    'inner-r1-00',
    'inner-r2-03',
    'inner-r2-07',
    'inner-r2-04',
  ],
  support: [
    'inner-r1-00',
    'inner-r2-03',
    'inner-r1-01',
    'inner-r2-07',
    'inner-r1-03',
    'inner-r2-04',
  ],
  control: [
    'inner-r1-00',
    'inner-r2-03',
    'inner-r1-01',
    'inner-r2-04',
    'inner-r2-06',
    'inner-r1-03',
  ],
  mobility: ['inner-r1-03', 'inner-r1-00', 'inner-r2-03', 'inner-r1-01', 'inner-r2-04'],
  utility: ['inner-r1-02', 'inner-r1-00', 'inner-r2-03', 'inner-r1-01', 'inner-r2-04'],
  balanced: [
    'inner-r1-00',
    'inner-r2-03',
    'inner-r1-01',
    'inner-r2-04',
    'inner-r1-03',
    'inner-r2-06',
    'inner-r2-08',
  ],
};
const ON_WEIGHT: Record<string, number> = {
  own: 1.2,
  rider: 1,
  blast: 0.9,
  ward: 0.9,
  body: 0.6,
  static: 0.5,
  chassis: 0.8,
};

export function nodeScore(id: string, role: Role): number {
  const e = NODE_AXES[id];
  if (!e) return 0;
  const hit =
    role === 'balanced'
      ? e.axes.length
      : e.axes.filter((a) => a === role).length * 2 + e.axes.length * 0.25;
  return hit * (ON_WEIGHT[e.on] ?? 0.5);
}

const SPECIALTY_AXIS: Record<Element, Role> = {
  fire: 'damage',
  metal: 'control',
  earth: 'survivability',
  light: 'utility',
  water: 'support',
  wood: 'support',
  air: 'mobility',
  dark: 'damage',
};
export const specialtyRole = (el: Element): Role => SPECIALTY_AXIS[el];

export interface PathSpec {
  calling: Calling;
  /** Master: [el]; Weaver: [a, b]; Spirit: the sides to climb, subset of ['light', 'dark'] (empty = chassis only) */
  elements: Element[];
  role?: Role;
}

const levelFor = (calling: Calling, points: number) => {
  for (let l = 1; l <= 20; l++) if (pool({ level: l, calling }) >= points) return l;
  return 20;
};

export function buildPath(spec: PathSpec, T: Tree = theTree()): string[] {
  const { calling } = spec;
  const els = spec.elements;
  const role = spec.role ?? 'balanced';
  const first = els[0] ?? 'light';
  const el1: Element = calling === 'spirit' ? 'light' : first;
  const el2: Element =
    calling === 'weaver' ? (els[1] ?? first) : calling === 'spirit' ? 'dark' : el1;
  const order: string[] = ['start'];
  const have = new Set(order);
  const legal = (id: string, p: number) =>
    whyNot(
      T,
      { level: levelFor(calling, p + 1), calling, el1, el2, taken: order },
      T.byId.get(id)!,
      order,
    ) === null;

  const nodesOf = (band: string, el: Element) =>
    T.nodes.filter((n) => n.band === band && n.sector !== null && ELEMENTS[n.sector] === el);
  const walk = (goal: string): boolean => {
    if (have.has(goal)) return true;
    // BFS from everything taken over the edges a character of this calling may use
    const prev = new Map<string, string | null>();
    const queue: string[] = [];
    for (const id of order) {
      prev.set(id, null);
      queue.push(id);
    }
    while (queue.length > 0 && !prev.has(goal)) {
      const cur = queue.shift()!;
      const n = T.byId.get(cur)!;
      for (const m of calling === 'weaver' ? [...n.edges, ...n.weaver] : [...n.edges]) {
        if (prev.has(m)) continue;
        prev.set(m, cur);
        queue.push(m);
      }
    }
    if (!prev.has(goal)) return false;
    const chain: string[] = [];
    for (let cur: string | null = goal; cur !== null && !have.has(cur); cur = prev.get(cur) ?? null)
      chain.unshift(cur);
    const added: string[] = [];
    for (const id of chain) {
      if (!legal(id, order.length - 1)) {
        for (const a of added) {
          order.pop();
          have.delete(a);
        }
        return false;
      }
      order.push(id);
      have.add(id);
      added.push(id);
    }
    return true;
  };

  const goals: string[] = [];
  // 1. inner band by role
  goals.push(...INNER_BY_ROLE[role].slice(0, 5));
  // 2. specialty clump of the first element
  const outer = nodesOf('outer', el1);
  const entrance = outer.find((n) => n.role === 'entrance');
  const exit = outer.find((n) => n.role === 'exit');
  const clumpRole = role === 'balanced' ? specialtyRole(el1) : role;
  const clumpBest = outer
    .filter((n) => n !== entrance && n !== exit)
    .sort(
      (a, b) => nodeScore(b.id, clumpRole) - nodeScore(a.id, clumpRole) || a.id.localeCompare(b.id),
    );
  if (entrance) goals.push(entrance.id);
  goals.push(...clumpBest.slice(0, 4).map((n) => n.id));
  if (exit) goals.push(exit.id);
  // 3. the Boundary wedges
  const wedgeEls = calling === 'spirit' ? els : calling === 'weaver' ? [el1, el2] : [el1];
  for (const el of wedgeEls)
    goals.push(
      ...nodesOf('ring', el)
        .sort(
          (a, b) =>
            nodeScore(b.id, clumpRole) - nodeScore(a.id, clumpRole) || a.id.localeCompare(b.id),
        )
        .map((n) => n.id),
    );
  // 4. mastery clumps (Master, Spirit)
  if (calling !== 'weaver')
    for (const el of calling === 'spirit' ? els : [el1]) {
      const mastery = nodesOf('element', el).sort(
        (a, b) =>
          nodeScore(b.id, role === 'balanced' ? SPECIALTY_AXIS[el] : role) -
            nodeScore(a.id, role === 'balanced' ? SPECIALTY_AXIS[el] : role) ||
          a.id.localeCompare(b.id),
      );
      goals.push(...mastery.map((n) => n.id));
    }
  // 5. the rest of the specialty clump and more inner nodes
  goals.push(...clumpBest.slice(4).map((n) => n.id));
  goals.push(...INNER_BY_ROLE[role].slice(5));
  goals.push(...T.nodes.filter((n) => n.band === 'inner').map((n) => n.id));

  let deferred: string[] = [];
  for (const g of goals) if (!walk(g)) deferred.push(g);
  for (let pass = 0; pass < 3 && deferred.length > 0; pass++) {
    const again: string[] = [];
    for (const g of deferred) if (!walk(g)) again.push(g);
    if (again.length === deferred.length) break;
    deferred = again;
  }
  return order;
}

export const AXIS_OF_ROLE: Record<Role, Axis6 | null> = {
  damage: 'damage',
  survivability: 'survivability',
  support: 'support',
  control: 'control',
  mobility: 'mobility',
  utility: 'utility',
  balanced: null,
};
