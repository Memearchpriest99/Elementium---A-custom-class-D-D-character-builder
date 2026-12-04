import { describe, expect, it } from 'vitest';
import { newCharacter } from '../../../core/character/character';
import { ELEMENTS, type Element } from '../../../core/config';
import { loadGameData } from '../../../data';
import type { Axis6 } from '../axes';
import { evaluate } from '../evaluate';
import { compileCharacter } from './compile';
import { NODE_AXES } from './nodeTable';

const d = loadGameData();

/** The axis a node's own tags name (the clump specialty); null for ordinary and ring nodes. */
const TAG_AXIS: Record<string, Axis6> = {
  'fire-damage': 'damage',
  'metal-control': 'control',
  'earth-defense': 'survivability',
  'water-healing': 'support',
  'wood-support': 'support',
  'air-mobility': 'mobility',
  'light-utility': 'utility',
  'dark-summoning': 'damage',
};
const elementOf = (id: string): Element => {
  const m = /^(?:element|outer|inner)-?(?:ring-)?([a-z]+)/.exec(id);
  const el = id.startsWith('outer-')
    ? id.split('-')[1]
    : id.startsWith('element-ring-')
      ? id.split('-')[2]
      : id.startsWith('element-')
        ? id.split('-')[1]
        : 'fire';
  void m;
  return (ELEMENTS as readonly string[]).includes(el!) ? (el as Element) : 'fire';
};

const scoresOf = (id: string | null, el: Element, level = 18, prereq: string[] = []) => {
  const spirit = el === 'light' || el === 'dark';
  const c = newCharacter({
    level,
    calling: spirit ? 'spirit' : 'master',
    el1: spirit ? 'light' : el,
    el2: spirit ? 'dark' : el,
    mainElement: spirit ? 'light' : el,
    taken: ['start', ...prereq, ...(id ? [id] : [])],
    baseScores: { str: 16, dex: 14, con: 14, int: 16, wis: 16, cha: 16 },
    classSkills: ['athletics', 'perception'],
  });
  const r = evaluate(compileCharacter(c, d), { level });
  // engine axes: the best of burst, nova and sustained before the survivability cap (a node worth little over a day is still not zero)
  const out = {} as Record<Axis6, number[]>;
  for (const a of [
    'damage',
    'survivability',
    'support',
    'control',
    'mobility',
    'utility',
  ] as const) {
    const x = a === 'mobility' || a === 'utility' ? null : r.detail[a];
    out[a] = [r.scores[a], ...(x ? [x.burst, x.nova, x.sustained] : [])];
  }
  return out;
};

describe('nodeAxes.json', () => {
  it('has an entry for every node and nothing else', () => {
    expect(Object.keys(NODE_AXES).sort()).toEqual(Object.keys(d.abilities).sort());
  });
  it('every node names the axes it moves, including the one its tags name', () => {
    for (const [id, a] of Object.entries(d.abilities)) {
      if (id === 'start') continue;
      const e = NODE_AXES[id]!;
      expect(e.axes.length, id).toBeGreaterThan(0);
      for (const t of a.tags)
        if (TAG_AXIS[t]) expect(e.axes, `${id} tag ${t}`).toContain(TAG_AXIS[t]);
      if (e.on !== 'chassis')
        expect(Object.keys(e.per ?? {}).length + Object.keys(e.v ?? {}).length, id).toBeGreaterThan(
          0,
        );
    }
  });
  it('adding any node raises one of its axes (no node is silently zero)', () => {
    const bad: string[] = [];
    for (const id of Object.keys(d.abilities)) {
      if (id === 'start') continue;
      const e = NODE_AXES[id]!;
      const el = elementOf(id);
      // chi nodes only bind where chi is scarce, body nodes need level 14: try both levels
      const ok = [8, 18].some((lv) => {
        const pre = id === 'outer-earth-defense-a' ? ['inner-r1-01'] : []; // Second Skin needs Elemental Guard
        const base = scoresOf(null, el, lv, pre);
        const with_ = scoresOf(id, el, lv, pre);
        return e.axes.some((a) => with_[a]!.some((v, i) => v > base[a]![i]! + 1e-9));
      });
      if (!ok) bad.push(id);
    }
    expect(bad).toEqual([]);
  });
});
