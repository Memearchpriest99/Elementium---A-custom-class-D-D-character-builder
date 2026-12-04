import { describe, expect, it } from 'vitest';
import { loadGameData } from '../../data';
import { computeDerived } from './derived';
import { affinityLine, newCharacter } from './character';
import { implementationFor } from './calling';

const D = loadGameData();

describe('affinityLine: one Affinity line for the review sheet, the PDF and the play header', () => {
  it('names a Master, a Weaver (with its main element) and a Spirit', () => {
    expect(
      affinityLine(newCharacter({ calling: 'master', el1: 'fire', mainElement: 'fire' })),
    ).toBe('Master (Fire)');
    expect(
      affinityLine(
        newCharacter({ calling: 'weaver', el1: 'fire', el2: 'earth', mainElement: 'earth' }),
      ),
    ).toBe('Weaver (Fire + Earth, main Earth)');
    expect(affinityLine(newCharacter({ calling: 'spirit', el1: 'light', el2: 'dark' }))).toBe(
      'Spirit (Light + Dark)',
    );
  });
});

describe('damageTypes: one damage-type list for every renderer and the Ward', () => {
  it('has damage types for each Calling', () => {
    for (const calling of ['master', 'weaver', 'spirit'] as const) {
      const c = newCharacter({ calling, el1: 'fire', el2: 'earth', mainElement: 'fire', level: 5 });
      expect(implementationFor(calling).damageTypes(c, D).length).toBeGreaterThan(0);
    }
  });

  it('is the list the Elemental Ward reduces against', () => {
    const c = newCharacter({
      calling: 'weaver',
      el1: 'fire',
      el2: 'earth',
      mainElement: 'fire',
      level: 5,
    });
    expect(computeDerived(c, D).ward!.wardTypes).toEqual(
      implementationFor(c.calling).damageTypes(c, D),
    );
  });
});
