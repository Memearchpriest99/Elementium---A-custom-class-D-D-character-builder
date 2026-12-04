// The Weaver's Calling: its answers to the Calling interface (calling.ts) and its own queries for the builder's Calling
// step. The Affinity rules (the non-opposite pair, the secondary element) stay in legal.ts; only the Weaver's choices live here.
import { BASE_ELEMENTS, EL_NAME, isWeaverPair, type Element } from '../config';
import type { Character } from './character';
import type { GameData } from './derived';
import type { CallingEntry, CallingImpl } from './calling';
import { CALLING_NAME, capitalise, clauseOf } from './callingText';
import {
  damageTypesFor,
  mainElementAbility,
  mainElementResistances,
  otherMainElementResistances,
} from './callingAffinity';
import { setOrderedPick } from './orderedPicks';
import type { WeaverBinding, WeaverFeature, WeaverMix } from '../../data/schemas';

/** Deepening picks needed by a level: 2 at L7 (one per element), 3 at L14. */
export const weaverDeepeningNeeded = (c: Character, d: GameData) =>
  c.calling !== 'weaver'
    ? 0
    : c.level >= d.weaver.levels.deepeningExtra
      ? 3
      : c.level >= d.weaver.levels.deepening
        ? 2
        : 0;

/** The Weaver's two mix cards: A>B (el1 vessel) then B>A. Empty for a non-Weaver or an illegal pair. */
export function weaverMixes(c: Character, d: GameData): WeaverMix[] {
  if (c.calling !== 'weaver') return [];
  const find = (v: Element, p: Element) =>
    d.weaver.mixes.find((m) => m.vessel === v && m.payload === p);
  return [find(c.el1, c.el2), find(c.el2, c.el1)].filter((m): m is WeaverMix => !!m);
}

/** Features a slot can take: slot 0 is el1's menu, slot 1 is el2's, slot 2 (L14) either menu minus what is already taken. */
export function weaverDeepeningOptions(
  c: Character,
  d: GameData,
  slot: 0 | 1 | 2,
): WeaverFeature[] {
  if (c.calling !== 'weaver') return [];
  const els = slot === 0 ? [c.el1] : slot === 1 ? [c.el2] : [c.el1, c.el2];
  const taken = c.weaverDeepening.filter((_, i) => i !== slot);
  return d.weaver.deepening.features.filter(
    (f) => els.includes(f.element) && !taken.includes(f.id),
  );
}

/** The Deepening features the Weaver has at this level (picks gated by level), in slot order. */
export function weaverDeepeningAt(c: Character, d: GameData): WeaverFeature[] {
  const ids = c.weaverDeepening.slice(0, weaverDeepeningNeeded(c, d));
  return ids.flatMap((id) => d.weaver.deepening.features.find((f) => f.id === id) ?? []);
}

/** The chosen Binding if the level allows it. */
export function weaverBindingOf(c: Character, d: GameData): WeaverBinding | null {
  if (c.calling !== 'weaver' || c.level < d.weaver.levels.binding || !c.weaverBinding) return null;
  return d.weaver.bindings[c.weaverBinding];
}

/** One Deepening slot the Weaver has at its level: what it offers and what is picked there. */
export interface WeaverDeepeningSlot {
  slot: 0 | 1 | 2;
  /** The level the slot opens at (7 for slots 0 and 1, 14 for slot 2). */
  level: number;
  /** The element the slot draws from; null for slot 2, which draws from either. */
  element: Element | null;
  /** The features the legality step keeps in this slot. */
  options: WeaverFeature[];
  chosen: string | null;
  /** A slot is open only once the earlier slots are filled (picks are in order); the step enables the next one. */
  enabled: boolean;
}

/** Everything the builder's Weaver part renders: the card, slot and Binding lists the legality step keeps. */
export interface WeaverStep {
  mixes: WeaverMix[];
  deepening: WeaverDeepeningSlot[];
  /** The Deepening features picked at this level, in slot order. */
  picked: WeaverFeature[];
  /** Every Deepening feature of the Weaver's two elements. */
  menu: WeaverFeature[];
  /** The Bindings to choose from (empty below the Binding level). */
  bindings: WeaverBinding[];
  binding: WeaverBinding | null;
  /** The Deepening section has a third slot (from the Deepening extra level): its legend names that level. */
  hasExtraDeepening: boolean;
  /** The chosen Binding's Elemental Body and Apex show at their levels. */
  bodyShown: boolean;
  apexShown: boolean;
}

/** The Weaver part of the Calling step; null for another Calling or below the Weave level. */
export function weaverStep(c: Character, d: GameData): WeaverStep | null {
  if (c.calling !== 'weaver' || c.level < d.weaver.levels.weave) return null;
  const L = d.weaver.levels;
  const need = weaverDeepeningNeeded(c, d);
  const slots = ([0, 1, 2] as const).slice(0, need);
  const binding = weaverBindingOf(c, d);
  return {
    mixes: weaverMixes(c, d),
    deepening: slots.map((slot) => ({
      slot,
      level: slot === 2 ? L.deepeningExtra : L.deepening,
      element: slot === 0 ? c.el1 : slot === 1 ? c.el2 : null,
      options: weaverDeepeningOptions(c, d, slot),
      chosen: c.weaverDeepening[slot] || null,
      enabled: slot === 0 || !!c.weaverDeepening[slot - 1],
    })),
    picked: weaverDeepeningAt(c, d),
    menu: d.weaver.deepening.features.filter((f) => f.element === c.el1 || f.element === c.el2),
    bindings: c.level >= L.binding ? Object.values(d.weaver.bindings) : [],
    binding,
    hasExtraDeepening: slots.length > 2,
    bodyShown: binding !== null && c.level >= L.body,
    apexShown: binding !== null && c.level >= L.apex,
  };
}

/** What a Weaver still has to choose, as open choices. */
function weaverOpenChoices(c: Character, d: GameData): string[] {
  if (c.calling !== 'weaver') return [];
  const L = d.weaver.levels,
    out: string[] = [];
  const need = weaverDeepeningNeeded(c, d);
  const slots: [number, 0 | 1 | 2][] = [
    [L.deepening, 0],
    [L.deepening, 1],
    [L.deepeningExtra, 2],
  ];
  for (const [lv, slot] of slots) {
    if (c.level < lv || c.weaverDeepening[slot]) continue;
    const opts = weaverDeepeningOptions(c, d, slot)
      .map((f) => f.name)
      .join(', ');
    out.push(
      slot === 2
        ? `Level ${lv}: choose one more Deepening feature from either element (${opts})`
        : `Level ${lv}: choose a Deepening feature from ${slot === 0 ? c.el1 : c.el2} (${opts})`,
    );
  }
  if (need > 0 && c.weaverDeepening.length > need)
    out.push('Too many Deepening features for your level');
  if (c.level >= L.binding && !c.weaverBinding)
    out.push(`Level ${L.binding}: choose your Binding (Harmony, Tension or Fusion)`);
  return out;
}

/** The Weaver's Calling for the sheet and the PDF reference page, in level order. */
export function weaverEntries(c: Character, d: GameData): CallingEntry[] {
  const W = d.weaver,
    L = W.levels,
    out: CallingEntry[] = [];
  if (c.calling !== 'weaver' || c.level < L.weave) return out;
  const add = (heading: string, text: string, rule: string | null = null) =>
    out.push({ heading, text, rule });
  add(
    `${W.weave.name} (Calling, level ${L.weave})`,
    `${W.weave.text} ${W.vocabulary.find((v) => v.startsWith('Mode:')) ?? ''}`.trim(),
    'calling:weaver:weave:text',
  );
  add(
    `${W.weave.combo.name} (level ${L.weave})`,
    capitalise(W.weave.combo.text),
    'calling:weaver:weave:combo',
  );
  add(
    `${W.weave.focus.name} (level ${L.weave})`,
    capitalise(W.weave.focus.text),
    'calling:weaver:weave:focus',
  );
  for (const m of weaverMixes(c, d)) {
    const lines = [
      `Bolt: ${m.bolt}`,
      `Twist, Bolt (+1 chi): ${m.twistBolt}`,
      `Twist, Blast (+1 chi): ${m.twistBlast}`,
      `Twist, Ward (+1 chi): ${m.twistWard}`,
      `Bend: ${m.bend}`,
    ];
    add(
      `${m.name} (${capitalise(m.vessel)} > ${capitalise(m.payload)}, ${m.role}, level ${L.weave})`,
      lines.join(' '),
    );
  }
  weaverDeepeningAt(c, d).forEach((f, i) =>
    add(
      `${f.name} (Deepening: ${capitalise(f.element)}, level ${i < 2 ? L.deepening : L.deepeningExtra})`,
      capitalise(f.text),
      `calling:weaver:deepening:${f.id}`,
    ),
  );
  const b = weaverBindingOf(c, d);
  if (c.level >= L.binding) {
    if (!b)
      add(`Unchosen Binding (level ${L.binding})`, W.bindingIntro, 'calling:weaver:binding:intro');
    else {
      add(
        `${b.name} Binding: ${b.feature.name} (level ${L.binding})`,
        `Prompt: ${b.prompt}. ${capitalise(b.feature.text)}`,
        `calling:weaver:binding:${b.id}:feature`,
      );
      if (c.level >= L.body)
        add(
          `${b.body.name} (level ${L.body})`,
          `Elemental Body takes this form. ${capitalise(b.body.text)}`,
          `calling:weaver:binding:${b.id}:body`,
        );
      if (c.level >= L.apex)
        add(
          `${b.apex.name} (Apex, level ${L.apex})`,
          capitalise(b.apex.text),
          `calling:weaver:binding:${b.id}:apex`,
        );
    }
  }
  return out;
}

/**
 * The Deepening picks the Weaver's elements allow, in order: pick 1 from el1, pick 2 from el2, pick 3 from either, no
 * duplicates. The first pick that breaks the rule and everything after it are dropped (later picks only make sense after
 * earlier ones). Unknown ids break it too.
 */
function legalDeepening(picks: string[], c: Character, d: GameData): string[] {
  const keep: string[] = [];
  for (const [i, id] of picks.entries()) {
    const feature = d.weaver.deepening.features.find((f) => f.id === id);
    const from = i === 0 ? [c.el1] : i === 1 ? [c.el2] : [c.el1, c.el2];
    if (!feature || !from.includes(feature.element) || keep.includes(id)) break;
    keep.push(id);
  }
  return keep;
}

/**
 * Clears the Weaver's own stale choices: picks above the level (2 from Deepening at L7, the third from L14), picks that
 * the Weaver's elements no longer allow (see legalDeepening), and a Binding below its level. For another Calling it
 * clears every Weaver field. Names each group it cleared.
 */
export function weaverClearStale(
  c: Character,
  d: GameData,
): { character: Character; cleared: string[] } {
  if (c.calling !== 'weaver') {
    if (c.weaverDeepening.length === 0 && c.weaverBinding === null)
      return { character: c, cleared: [] };
    return {
      character: { ...c, weaverDeepening: [], weaverBinding: null },
      cleared: ['Weaver choices'],
    };
  }
  const cleared: string[] = [];
  const picks = legalDeepening(c.weaverDeepening.slice(0, weaverDeepeningNeeded(c, d)), c, d);
  if (picks.length < c.weaverDeepening.length) cleared.push('Weaver Deepening');
  let binding = c.weaverBinding;
  if (binding && c.level < d.weaver.levels.binding) {
    binding = null;
    cleared.push('Weaver Binding');
  }
  if (picks.length === c.weaverDeepening.length && binding === c.weaverBinding)
    return { character: c, cleared };
  return { character: { ...c, weaverDeepening: picks, weaverBinding: binding }, cleared };
}

/** The note Elemental Bending adds for a Weaver's blend modes. */
const WEAVER_BLEND_NOTE =
  "In a blend mode (first > second element) the mix card's Bolt effect and Bend replace this element's additional effect and utilities; the element lists above apply to your pure modes.";

/** The Weaver's implementation of the Calling interface. */
export const weaver: CallingImpl = {
  name: CALLING_NAME.weaver,
  description:
    'Weaver: two elements, one main. Weaver-only tree connections; own Boundary wedges at level 15.',
  clause: (text) => clauseOf('weaver', text),
  clearStale: weaverClearStale,
  openChoices: weaverOpenChoices,
  entries: weaverEntries,
  // Elemental Resistance: the main element's damage types (shared with the Weaver, callingAffinity.ts).
  resistanceOptions: mainElementResistances,
  otherResistances: otherMainElementResistances,
  primaryElements: (c) => [c.el1, c.el2],
  affinityPickers: () => ({
    elements: 'pair',
    elementsNote: null,
    mainElement: true,
    blendNote: WEAVER_BLEND_NOTE,
  }),
  affinityLabel: (c) => `${EL_NAME[c.el1]} + ${EL_NAME[c.el2]}`,
  mainElementNote: (c) => `main ${EL_NAME[c.mainElement]}`,
  mainAbility: mainElementAbility,
  settleAffinity: (c) => {
    let { el1, el2, mainElement } = c;
    if (!BASE_ELEMENTS.includes(el1)) el1 = 'fire';
    if (!BASE_ELEMENTS.includes(el2) || !isWeaverPair(el1, el2))
      el2 = BASE_ELEMENTS.find((e) => isWeaverPair(el1, e))!;
    if (mainElement !== el1 && mainElement !== el2) mainElement = el1;
    return { ...c, el1, el2, mainElement };
  },
  damageTypes: (c, d) => damageTypesFor(d, [c.el1, c.el2]),
  // the pair's element that is not the main one
  secondaryElement: (c) => (c.mainElement === c.el1 ? c.el2 : c.el1),
  affinityIssue: (c) => {
    if (c.el1 === c.el2) return 'A Weaver needs two different elements';
    if (!isWeaverPair(c.el1, c.el2))
      return 'A Weaver cannot pair opposite elements (Fire/Water, Metal/Wood, Earth/Air)';
    return null;
  },
};

/**
 * Sets the Weaver's Deepening feature in `slot` (0 and 1 from el1 and el2, 2 from either). The open slot (every earlier
 * one filled) takes its own index, a slot past the open one is refused, and clearing (null) clears the later slots too.
 */
export function setWeaverDeepening(c: Character, slot: number, id: string | null): Character {
  const weaverDeepening = setOrderedPick(c.weaverDeepening, slot, id || null);
  return weaverDeepening ? { ...c, weaverDeepening } : c;
}
