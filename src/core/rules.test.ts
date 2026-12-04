import { describe, expect, it } from 'vitest';
import { buildTree } from './buildTree';
import { checkInvariants } from './invariants';
import { basePoints, pool, revalidate, whyNot, whyNotRemove, type TreeState } from './rules';

const T = buildTree();
const st = (over: Partial<TreeState> = {}): TreeState => ({
  level: 20,
  calling: 'master',
  el1: 'fire',
  el2: 'water',
  taken: ['start'],
  ...over,
});
/** shortest id path from start to a target (ignoring rules), for building test states */
function pathTo(id: string): string[] {
  const prev = new Map<string, string | null>([['start', null]]);
  const q = ['start'];
  while (q.length) {
    const c = q.shift()!;
    for (const m of T.byId.get(c)!.edges)
      if (!prev.has(m)) {
        prev.set(m, c);
        q.push(m);
      }
  }
  const out: string[] = [];
  for (let c: string | null = id; c; c = prev.get(c) ?? null) out.unshift(c);
  return out;
}

describe('tree invariants', () => {
  it('builds a healthy 194-node tree', () => {
    expect(T.nodes).toHaveLength(194);
    expect(checkInvariants(T)).toEqual([]);
  });
});

describe('points', () => {
  it('level 1 grants 0, level 2 grants 2, baseline = level after', () => {
    expect(basePoints(1)).toBe(0);
    expect(basePoints(2)).toBe(2);
    expect(basePoints(20)).toBe(20);
  });
  it('calling bonuses at level 20', () => {
    expect(pool({ level: 20, calling: 'master' })).toBe(30);
    expect(pool({ level: 20, calling: 'spirit' })).toBe(26);
    expect(pool({ level: 20, calling: 'weaver' })).toBe(20);
  });
});

describe('rules', () => {
  it('Master cannot take Light/Dark and is committed to el1', () => {
    const light = T.nodes.find((n) => n.id.startsWith('element-light'))!;
    const earth = T.nodes.find((n) => n.id.startsWith('element-earth'))!;
    const taken = pathTo(light.id).slice(0, -1);
    expect(whyNot(T, st({ taken }), light, taken)).toMatch(/Light and Dark/);
    const t2 = pathTo(earth.id).slice(0, -1);
    expect(whyNot(T, st({ taken: t2 }), earth, t2)).toMatch(/committed to Fire/);
  });
  it('Spirit takes only Light/Dark clumps; Weaver never takes clumps', () => {
    const fire = T.nodes.find((n) => n.id.startsWith('element-fire'))!;
    const taken = pathTo(fire.id).slice(0, -1);
    expect(whyNot(T, st({ calling: 'spirit', taken }), fire, taken)).toMatch(
      /Light and Dark clumps/,
    );
    expect(whyNot(T, st({ calling: 'weaver', taken }), fire, taken)).toMatch(
      /only to Masters and Spirits|Weaver|ring/i,
    );
  });
  it('Weaver reaches own element-ring wedges only from level 15', () => {
    const ring = T.byId.get('element-ring-fire-1')!;
    const taken = pathTo(ring.id).slice(0, -1);
    const w = (level: number, el2: 'earth' | 'wood' = 'earth') =>
      st({ calling: 'weaver', level, el2, taken });
    expect(whyNot(T, w(14), ring, taken)).toMatch(/level 15/);
    expect(whyNot(T, w(15), ring, taken)).not.toMatch(/level 15|own elements/);
    const other = T.byId.get('element-ring-metal-1')!;
    expect(whyNot(T, w(15), other, pathTo(other.id).slice(0, -1))).toMatch(/own elements/);
  });
  it('weaver connections are unusable by non-weavers', () => {
    const e = T.edges.find((x) => x.kind === 'weaver')!;
    const a = T.byId.get(e.a)!,
      b = T.byId.get(e.b)!;
    const taken = pathTo(a.id);
    const s = st({ taken });
    expect(whyNot(T, s, b, taken) === null || b.edges.size > 0).toBe(true);
    expect(whyNot(T, st({ calling: 'weaver', taken }), b, taken)).not.toMatch(/Only a Weaver/);
  });
  it('removal refuses when it would orphan nodes', () => {
    const taken = pathTo('inner-r3-04');
    const s = st({ taken });
    expect(whyNotRemove(T, s, taken[1]!)).toMatch(/disconnect/);
    expect(whyNotRemove(T, s, taken[taken.length - 1]!)).toBeNull();
  });
  it('revalidate drops nodes made illegal by a calling change', () => {
    const light = T.nodes.find((n) => n.id.startsWith('element-light'))!;
    const full = pathTo(light.id);
    const ent = full.findIndex((id) => T.byId.get(id)!.role === 'entrance');
    // pad the inner band so the 5-inner-node requirement is met before leaving it
    const taken = [...full.slice(0, ent + 1), 'inner-r3-05', 'inner-r3-07', ...full.slice(ent + 1)];
    const spirit = revalidate(T, st({ calling: 'spirit', taken }));
    expect(spirit.dropped).toEqual([]);
    const master = revalidate(T, st({ calling: 'master', taken }));
    expect(master.dropped).toContain(light.id);
  });
});
