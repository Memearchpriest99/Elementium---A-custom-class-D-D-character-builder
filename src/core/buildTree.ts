import {
  CLUMP_R,
  ELEMENTS,
  RINGS,
  SPECIALTY,
  SYMBOL,
  SYMBOLS,
  angDiff,
  deg,
  sectorCenter,
  sectorOfAngle,
  signedDiff,
  type Band,
} from './config';

export type NodeKind = 'start' | 'ordinary' | 'advanced';
export type NodeRole = 'entrance' | 'exit' | 'clump-entrance';
export type EdgeKind = 'normal' | 'crossing' | 'weaver';

export interface TreeNode {
  id: string;
  ring: number;
  i: number;
  angle: number;
  band: Band;
  x: number;
  y: number;
  /** angular sector 0..7 for every node (inner nodes too) */
  sec: number;
  /** element sector, null in the inner band */
  sector: number | null;
  kind: NodeKind;
  role?: NodeRole;
  edges: Set<string>;
  weaver: Set<string>;
}
export interface TreeEdge {
  a: string;
  b: string;
  kind: EdgeKind;
}
export interface Tree {
  nodes: TreeNode[];
  edges: TreeEdge[];
  byId: Map<string, TreeNode>;
  rings: TreeNode[][];
}

const pad = (i: number) => String(i).padStart(2, '0');
const dist = (a: { x: number; y: number }, b: { x: number; y: number }) =>
  Math.hypot(a.x - b.x, a.y - b.y);

export function buildTree(): Tree {
  const nodes: TreeNode[] = [],
    rings: TreeNode[][] = [],
    edges: TreeEdge[] = [];
  const add = (n: Omit<TreeNode, 'edges' | 'weaver'>): TreeNode => {
    const node: TreeNode = { ...n, edges: new Set(), weaver: new Set() };
    nodes.push(node);
    return node;
  };

  RINGS.forEach((cfg, k) => {
    rings[k] = [];
    for (let i = 0; i < cfg.n; i++) {
      const angle = -90 + (360 * (i + cfg.off)) / cfg.n;
      const sec = sectorOfAngle(angle);
      const n = add({
        id: '',
        ring: k,
        i,
        angle,
        band: cfg.band,
        x: cfg.r * Math.cos(deg(angle)),
        y: cfg.r * Math.sin(deg(angle)),
        sec,
        sector: cfg.band === 'inner' ? null : sec,
        kind: 'ordinary',
      });
      if (k === 0) n.kind = 'start';
      if (k === 3 && i % 2 === 0) {
        n.kind = 'advanced';
        n.role = 'entrance';
      }
      if (k === 6 && i % 3 === 0) {
        n.kind = 'advanced';
        n.role = 'exit';
      }
      rings[k]!.push(n);
    }
  });

  rings[0]![0]!.id = 'start';
  for (let k = 1; k <= 3; k++) rings[k]!.forEach((n) => (n.id = `inner-r${k}-${pad(n.i)}`));
  for (let s = 0; s < 8; s++) {
    const c = sectorCenter(s),
      el = ELEMENTS[s]!;
    [4, 5, 6]
      .flatMap((k) =>
        rings[k]!.filter((n) => n.sec === s).sort(
          (a, b) => signedDiff(a.angle, c) - signedDiff(b.angle, c),
        ),
      )
      .forEach(
        (n, j) =>
          (n.id = `outer-${el}-${SPECIALTY[s]!.toLowerCase()}-${String.fromCharCode(97 + j)}`),
      );
    rings[7]!
      .filter((n) => n.sec === s)
      .sort((a, b) => signedDiff(a.angle, c) - signedDiff(b.angle, c))
      .forEach((n, j) => (n.id = `element-ring-${el}-${j + 1}`));
  }

  const link = (a: TreeNode, b: TreeNode, kind: EdgeKind = 'normal') => {
    if (a === b || a.edges.has(b.id)) return;
    a.edges.add(b.id);
    b.edges.add(a.id);
    edges.push({ a: a.id, b: b.id, kind });
  };
  const nearestBy = (list: TreeNode[], f: (n: TreeNode) => number) =>
    list.reduce((best, n) => (f(n) < f(best) ? n : best));

  for (let k = 1; k < RINGS.length; k++) {
    const r = rings[k]!;
    for (let i = 0; i < r.length; i++) {
      const a = r[i]!,
        b = r[(i + 1) % r.length]!;
      if (k < 4 || a.sec === b.sec) link(a, b);
    }
  }
  rings[1]!.forEach((n) => link(n, rings[0]![0]!));
  for (const [ka, kb] of [
    [1, 2],
    [2, 3],
    [4, 5],
    [5, 6],
  ] as const) {
    const outer = ka >= 4;
    for (const [from, to] of [
      [ka, kb],
      [kb, ka],
    ] as const) {
      for (const n of rings[from]!) {
        const cands = outer ? rings[to]!.filter((m) => m.sec === n.sec) : rings[to]!;
        link(
          n,
          nearestBy(cands, (m) => angDiff(m.angle, n.angle)),
        );
      }
    }
  }
  rings[3]!
    .filter((n) => n.role === 'entrance')
    .forEach((n) =>
      link(
        n,
        nearestBy(
          rings[4]!.filter((m) => m.sec === n.sec),
          (m) => angDiff(m.angle, n.angle),
        ),
        'crossing',
      ),
    );
  rings[6]!
    .filter((n) => n.role === 'exit')
    .forEach((n) =>
      link(
        n,
        nearestBy(
          rings[7]!.filter((m) => m.sec === n.sec),
          (m) => angDiff(m.angle, n.angle),
        ),
        'crossing',
      ),
    );
  // weaver-only connections: one per divider on the first (ring 4) and third (ring 6) outer rings
  for (const ring of [4, 6]) {
    for (let k = 0; k < 8; k++) {
      const div = -90 + 22.5 + 45 * k;
      const a = nearestBy(
        rings[ring]!.filter((m) => m.sec === k),
        (m) => angDiff(m.angle, div),
      );
      const b = nearestBy(
        rings[ring]!.filter((m) => m.sec === (k + 1) % 8),
        (m) => angDiff(m.angle, div),
      );
      a.weaver.add(b.id);
      b.weaver.add(a.id);
      edges.push({ a: a.id, b: b.id, kind: 'weaver' });
    }
  }
  for (let s = 0; s < 8; s++) {
    const phi = deg(sectorCenter(s)),
      sym = SYMBOL[s]!,
      def = SYMBOLS[sym],
      el = ELEMENTS[s]!;
    const o = { x: Math.cos(phi), y: Math.sin(phi) },
      t = { x: -Math.sin(phi), y: Math.cos(phi) };
    const c = { x: CLUMP_R * o.x, y: CLUMP_R * o.y };
    const cl = def.pts.map(([u, v], idx) =>
      add({
        id: `element-${el}-${sym}-${idx}`,
        band: 'element',
        ring: 8,
        i: idx,
        angle: 0,
        sector: s,
        sec: s,
        kind: 'ordinary',
        x: c.x + u * t.x + v * o.x,
        y: c.y + u * t.y + v * o.y,
      }),
    );
    def.e.forEach(([a, b]) => link(cl[a]!, cl[b]!));
    const minV = Math.min(...def.pts.map((p) => p[1]));
    const entr =
      def.entr ??
      def.pts.map((p, i) => (Math.abs(p[1] - minV) < 1e-6 ? i : -1)).filter((i) => i >= 0);
    const wedge = rings[7]!.filter((m) => m.sec === s);
    entr.forEach((i) => {
      cl[i]!.role = 'clump-entrance';
      link(
        cl[i]!,
        nearestBy(wedge, (m) => dist(m, cl[i]!)),
        'crossing',
      );
    });
  }
  return { nodes, edges, byId: new Map(nodes.map((n) => [n.id, n])), rings };
}

export const markerR = (n: TreeNode) =>
  n.kind === 'start'
    ? 11
    : n.kind === 'advanced'
      ? 8
      : n.band === 'ring'
        ? 5
        : n.band === 'element'
          ? 4
          : 6;

/** Stable node numbers for printing and ability text: 0 is the start node, then the order of `Tree.nodes`. */
export const nodeNumbers = (T: Tree) => new Map(T.nodes.map((n, i) => [n.id, i]));
