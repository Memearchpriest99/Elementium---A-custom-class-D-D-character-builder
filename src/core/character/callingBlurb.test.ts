import { describe, expect, it } from 'vitest';
import { CALLINGS } from '../config';
import { CALLING_BLURB, GLOSSARY, glossaryMeaning, splitTerms } from './callingBlurb';

/** The blurb as the player reads it: each glossary marker shows as its label (plus any glued ending). */
const shown = (text: string) =>
  splitTerms(text)
    .map((p) => (p.kind === 'text' ? p.text : GLOSSARY[p.id].label + (p.suffix ?? '')))
    .join('');

/** The wording in docs/design/Elementium_4.docx (first letter capitalised). */
const DOCX: Record<string, string> = {
  master:
    'Master the use of a single element, reaching the epitome of that element. If you choose Master, choose 1 element from the 6 elements; this choice sets your main ability score and cannot be changed. You gain full access to the element band of the skill tree for your element and 1 extra chakra at every even level. Light and Dark are closed to you.',
  weaver:
    'Master the combination of 2 elements, allowing for more versatility. If you choose Weaver, choose 2 elements from the 6 elements (not opposites: Fire and Water, Metal and Wood, and Earth and Air cannot be paired), and you must also choose one of them as your main element, the element that decides your main ability modifier for class-related rolls and ability checks. Once a Weaver chooses their two elements, neither can be changed. You can use the Weaver-only connections of the skill tree, and at 15th level you gain access to the Boundary wedges of your own two elements.',
  spirit:
    'Master the use of both light and dark energy, balancing between them. If you choose Spirit, you instead gain the light and dark elements, and your main ability modifier is set to wisdom. You can take both the Light and Dark element clumps of the skill tree, and you gain 1 extra chakra every third level.',
};

describe('calling blurbs', () => {
  it('has one blurb per Calling, worded as in the class document', () => {
    expect(Object.keys(CALLING_BLURB).sort()).toEqual([...CALLINGS].sort());
    for (const c of CALLINGS) expect(shown(CALLING_BLURB[c]), c).toBe(DOCX[c]);
  });

  it('uses only glossary terms that exist', () => {
    for (const c of CALLINGS) {
      const parts = splitTerms(CALLING_BLURB[c]);
      expect(parts.some((p) => p.kind === 'text' && p.text.includes('[['))).toBe(false);
    }
  });

  it('keeps each glossary term to one short sentence', () => {
    for (const [id, e] of Object.entries(GLOSSARY)) {
      expect(e.meaning, id).toMatch(/^[^.]+\.$/);
      expect(e.meaning.length, id).toBeLessThan(160);
    }
  });
});

describe('glossary hints', () => {
  it('lists only the elements the Calling can use', () => {
    for (const c of ['master', 'weaver'] as const) {
      const m = glossaryMeaning('element', c);
      expect(m, c).not.toMatch(/Light|Dark/);
      expect(m, c).toMatch(/Fire/);
    }
    expect(glossaryMeaning('element', 'spirit')).toMatch(/Light and Dark/);
  });
  it('words the chakra and main element hints as specified', () => {
    expect(GLOSSARY.chakra.meaning).toBe(
      "The points you spend on the class' skill tree; you earn them as you level up.",
    );
    expect(GLOSSARY.mainElement.meaning).toMatch(
      /decides your main ability modifier for class-related rolls and ability checks.*both elements cannot be changed once chosen/,
    );
  });
});

describe('splitTerms', () => {
  it('keeps an ending glued to a term inside it, so the mark follows the whole word', () => {
    expect(splitTerms('two [[element]]s.')).toEqual([
      { kind: 'text', text: 'two ' },
      { kind: 'term', id: 'element', suffix: 's' },
      { kind: 'text', text: '.' },
    ]);
  });

  it('splits text and terms in order', () => {
    expect(splitTerms('A [[element]] is [[chakra]].')).toEqual([
      { kind: 'text', text: 'A ' },
      { kind: 'term', id: 'element' },
      { kind: 'text', text: ' is ' },
      { kind: 'term', id: 'chakra' },
      { kind: 'text', text: '.' },
    ]);
  });

  it('keeps an unknown marker as text', () => {
    expect(splitTerms('see [[nope]]')).toEqual([
      { kind: 'text', text: 'see ' },
      { kind: 'text', text: '[[nope]]' },
    ]);
  });
});
