import { describe, expect, it } from 'vitest';
import { newCharacter, type Character } from './character';
import { implementationFor } from './calling';

const labelOf = (c: Character) => implementationFor(c.calling).affinityLabel(c);

describe('Calling affinityLabel: the element names the sheet and the tree tooltip show', () => {
  it('names the Master element, the Weaver pair and the Spirit light and dark', () => {
    expect(labelOf(newCharacter({ calling: 'master', el1: 'fire', mainElement: 'fire' }))).toBe(
      'Fire',
    );
    expect(
      labelOf(newCharacter({ calling: 'weaver', el1: 'fire', el2: 'earth', mainElement: 'fire' })),
    ).toBe('Fire + Earth');
    expect(labelOf(newCharacter({ calling: 'spirit', el1: 'light', el2: 'dark' }))).toBe(
      'Light + Dark',
    );
  });
});
