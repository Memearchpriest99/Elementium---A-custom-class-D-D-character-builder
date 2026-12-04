import { describe, expect, it } from 'vitest';
import { loadGameData } from './index';
import { ALL_NODE_TAGS, TOPIC_TAGS, nodeElement, nodeTags } from './nodeTags';

const D = loadGameData();

describe('node tags', () => {
  it('every node carries exactly its canonical tags', () => {
    for (const [id, a] of Object.entries(D.abilities)) expect(a.tags, id).toEqual(nodeTags(id, a));
  });
  it('uses only the defined tag set, without repeats', () => {
    for (const [id, a] of Object.entries(D.abilities)) {
      expect(new Set(a.tags).size, id).toBe(a.tags.length);
      for (const t of a.tags) expect(ALL_NODE_TAGS, `${id} ${t}`).toContain(t);
    }
  });
  it('tags the region first and every element node with its element', () => {
    for (const [id, a] of Object.entries(D.abilities)) {
      expect(a.tags[0], id).toBe(a.tier.startsWith('outer') ? 'outer' : a.tier);
      const el = nodeElement(id);
      if (el) expect(a.tags, id).toContain(el);
    }
  });
  it('tags every feature upgrade with its feature, and every topic tag finds nodes (Callings excepted)', () => {
    const used = new Set(Object.values(D.abilities).flatMap((a) => a.tags));
    for (const t of TOPIC_TAGS) if (!['master', 'weaver', 'spirit'].includes(t)) expect(used.has(t), t).toBe(true);
    expect(D.abilities['inner-r2-00']!.tags).toContain('bending');
    expect(D.abilities['element-wood-tree-8']!.tags).toContain('elemental body');
  });
});
