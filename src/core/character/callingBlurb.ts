import type { Calling } from '../config';

/**
 * The Calling blurbs, worded as in the class document (Elementium_4.docx, "Choose a Calling"). Keep them in step with it.
 * A `[[id]]` marker in a blurb is a glossary term; the builder shows it with a tooltip (see `splitTerms`).
 */
export const CALLING_BLURB: Record<Calling, string> = {
  master:
    'Master the use of a single [[element]], reaching the epitome of that element. If you choose Master, choose 1 element from the 6 elements; this choice sets your main ability score and cannot be changed. You gain full access to the element band of the skill tree for your element and 1 extra [[chakra]] at every even level. Light and Dark are closed to you.',
  weaver:
    'Master the combination of 2 elements, allowing for more versatility. If you choose Weaver, choose 2 elements from the 6 elements (not opposites: Fire and Water, Metal and Wood, and Earth and Air cannot be paired), and you must also choose one of them as your [[mainElement]], the element that decides your main ability modifier for class-related rolls and ability checks. Once a Weaver chooses their two elements, neither can be changed. You can use the Weaver-only connections of the skill tree, and at 15th level you gain access to the Boundary wedges of your own two elements.',
  spirit:
    'Master the use of both light and dark energy, balancing between them. If you choose Spirit, you instead gain the light and dark elements, and your main ability modifier is set to wisdom. You can take both the Light and Dark element clumps of the skill tree, and you gain 1 extra chakra every third level.',
};

/** Glossary: each term is one short sentence. `label` is how the term reads in the text. */
export const GLOSSARY = {
  element: {
    label: 'element',
    meaning:
      'One of the eight elements: Fire, Water, Wood, Metal, Earth and Air, plus Light and Dark.',
  },
  affinity: {
    label: 'affinity',
    meaning:
      'The element or elements your Calling bends; it decides which Bending options you have.',
  },
  mainElement: {
    label: 'main element',
    meaning:
      'The element that decides your main ability modifier for class-related rolls and ability checks; both elements cannot be changed once chosen.',
  },
  bending: {
    label: 'Bending',
    meaning:
      'Using an element for an Action or Bonus Action: a Bolt (a ranged attack) or a Bend (a minor utility).',
  },
  chakra: {
    label: 'chakra',
    meaning: "The points you spend on the class' skill tree; you earn them as you level up.",
  },
  rite: {
    label: 'rite',
    meaning: 'A one-time completion, at level 10, that unlocks an imprint for one sub-element.',
  },
  imprint: {
    label: 'imprint',
    meaning:
      'A lasting choice made with your rite; it carries into your Elemental Body at level 14.',
  },
  binding: {
    label: 'binding',
    meaning:
      'A Weaver\u2019s level 10 choice, Harmony, Tension or Fusion, that changes how the pair works.',
  },
} as const;

export type GlossaryId = keyof typeof GLOSSARY;

/** What a term means for a given Calling: "element" lists only the elements that Calling can use (a Master has no Light or Dark). */
export function glossaryMeaning(id: GlossaryId, calling?: Calling): string {
  if (id === 'element' && calling !== undefined)
    return calling === 'spirit'
      ? 'The elements of a Spirit: Light and Dark.'
      : 'One of the six elements you can use: Fire, Water, Wood, Metal, Earth and Air.';
  return GLOSSARY[id].meaning;
}

/** A term's `suffix` is the ending glued to it in the text ("[[element]]s"), shown inside the term so the mark follows the whole word. */
export type BlurbPart =
  { kind: 'text'; text: string } | { kind: 'term'; id: GlossaryId; suffix?: string };

/** Splits a blurb into plain text and glossary terms. An unknown `[[id]]` stays as plain text, so a typo shows rather than vanishes. */
export function splitTerms(text: string): BlurbPart[] {
  const parts: BlurbPart[] = [];
  const re = /\[\[([a-zA-Z]+)\]\]([a-z]*)/g;
  let last = 0;
  for (const m of text.matchAll(re)) {
    const at = m.index ?? 0;
    if (at > last) parts.push({ kind: 'text', text: text.slice(last, at) });
    const id = m[1]!;
    const suffix = m[2];
    if (id in GLOSSARY)
      parts.push(
        suffix
          ? { kind: 'term', id: id as GlossaryId, suffix }
          : { kind: 'term', id: id as GlossaryId },
      );
    else parts.push({ kind: 'text', text: m[0] });
    last = at + m[0].length;
  }
  if (last < text.length) parts.push({ kind: 'text', text: text.slice(last) });
  return parts;
}
