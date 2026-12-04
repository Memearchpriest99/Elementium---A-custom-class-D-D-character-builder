// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { newCharacter } from '../../../core/character/character';
import { D, mountNode, unmountAll, createElement } from '../../../testing/fixtures';
import { Stats } from './Stats';

afterEach(unmountAll);

describe('Stats alignment', () => {
  const host = () =>
    mountNode(createElement(Stats, { c: newCharacter(), set: () => {}, d: D, sources: null }));

  it('centres the Base, Cost, Final and Mod columns under their titles', () => {
    const h = host();
    const heads = [...h.querySelectorAll('th.num')].map((t) => t.textContent);
    expect(heads).toEqual(['Base', 'Cost', 'Final', 'Mod']);
    const row = h.querySelector('tbody tr')!;
    expect(row.querySelectorAll('td.num')).toHaveLength(4);
  });

  it('uses one shared gap above the footnote and below Points left', () => {
    const h = host();
    expect(h.querySelector('p.stats-gap-below')?.textContent).toContain('Points left');
    expect(h.querySelector('.text.stats-gap-above')?.textContent).toContain('Final includes');
  });
});
