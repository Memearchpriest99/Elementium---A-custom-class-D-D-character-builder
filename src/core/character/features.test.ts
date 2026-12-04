import { describe, expect, it } from 'vitest';
import { ELEMENTS } from '../config';
import { newCharacter } from './character';
import { variantsFor, variantsToShow } from './features';
import { loadGameData } from '../../data/index';

const D = loadGameData();
const node = D.abilities['inner-r3-10']!; // #24, Rally (Wood / Support)
const els = (list: { element: string }[]) => list.map((v) => v.element);

describe('variantsToShow (tree tooltip element filter)', () => {
  it('shows only the variants the Affinity uses: Master one, Weaver two, Spirit Light and Dark', () => {
    expect(
      els(variantsToShow(newCharacter({ calling: 'master', el1: 'earth' }), node, false)),
    ).toEqual(['earth']);
    expect(
      els(
        variantsToShow(newCharacter({ calling: 'weaver', el1: 'fire', el2: 'earth' }), node, false),
      ),
    ).toEqual(['fire', 'earth']);
    expect(
      els(
        variantsToShow(newCharacter({ calling: 'spirit', el1: 'light', el2: 'dark' }), node, false),
      ),
    ).toEqual(['light', 'dark']);
  });

  it('shows every variant when Shift is held, in the element order', () => {
    const all = els(variantsToShow(newCharacter({ calling: 'master', el1: 'earth' }), node, true));
    expect(all).toEqual(ELEMENTS.filter((e) => node.elementModifiers?.[e]));
    expect(all.length).toBeGreaterThan(2);
  });

  it('matches variantsFor when Shift is not held', () => {
    const c = newCharacter({ calling: 'weaver', el1: 'metal', el2: 'air' });
    expect(variantsToShow(c, node, false)).toEqual(variantsFor(c, node));
  });

  it('returns nothing for a node with no element variants, even with Shift held', () => {
    expect(
      variantsToShow(newCharacter({ calling: 'master', el1: 'earth' }), D.abilities['start'], true),
    ).toEqual([]);
  });
});
