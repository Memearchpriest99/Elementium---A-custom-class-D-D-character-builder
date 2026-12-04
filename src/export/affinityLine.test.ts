// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { loadGameData } from '../data';
import { newCharacter } from '../core/character/character';
import { sheetValues } from './sheetFields';

const D = loadGameData();

describe('the PDF sheet names the Affinity with the shared line', () => {
  it('writes the Weaver line with its main element', () => {
    const c = newCharacter({
      calling: 'weaver',
      el1: 'fire',
      el2: 'earth',
      mainElement: 'fire',
      level: 5,
    });
    expect(sheetValues(c, D).text['Features and Traits']).toContain(
      'Elemental Calling: Weaver (Fire + Earth, main Fire)',
    );
  });

  it('writes the Spirit line', () => {
    const c = newCharacter({ calling: 'spirit', el1: 'light', el2: 'dark', level: 5 });
    expect(sheetValues(c, D).text['Features and Traits']).toContain(
      'Elemental Calling: Spirit (Light + Dark)',
    );
  });
});
