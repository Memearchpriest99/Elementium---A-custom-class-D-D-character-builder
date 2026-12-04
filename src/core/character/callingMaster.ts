// The Master Calling behind the Calling interface (calling.ts): its sub-elements, Rite and Imprints, its stale-choice
// clearing, open choices and sheet entries. Its own queries (subElementOptions, masterState, masterStep) also serve the builder step.
import type { CallingImprint, SubElement } from '../../data/schemas';
import { BASE_ELEMENTS, EL_NAME } from '../config';
import type { CallingEntry, CallingImpl } from './calling';
import type { Character } from './character';
import type { GameData } from './derived';
import { clauseOf, CALLING_NAME } from './callingText';
import {
  damageTypesFor,
  mainElementAbility,
  mainElementResistances,
  otherMainElementResistances,
} from './callingAffinity';

/** Sub-elements a Master of this character's element can choose from (empty while that element is undrafted or for other affinities). */
export function subElementOptions(c: Character, d: GameData): SubElement[] {
  return c.calling === 'master' ? (d.calling.elements[c.el1]?.subElements ?? []) : [];
}

export interface CallingState {
  sub: SubElement;
  /** Set once the Rite is complete (L10+) and an Imprint is chosen. */
  imprint: CallingImprint | null;
  /** L10+ without a completed Rite: only the dormant spark applies. */
  unawakened: boolean;
}

/** The Master's Calling as it applies at this level; null below the Discovery level or while no sub-element is chosen. */
export function masterState(c: Character, d: GameData): CallingState | null {
  if (c.level < d.calling.levels.discovery) return null;
  const sub = subElementOptions(c, d).find((s) => s.id === c.subElement);
  if (!sub) return null;
  const imprint =
    c.level >= d.calling.levels.rite && c.riteSubElement === sub.id
      ? (sub.imprints.find((i) => i.id === c.imprint) ?? null)
      : null;
  return { sub, imprint, unawakened: c.level >= d.calling.levels.rite && !imprint };
}

/** Everything the Calling step shows for a Master, so the step renders it and re-derives none of it. */
export interface MasterStep {
  options: SubElement[];
  state: CallingState | null;
  /** The Rite and its checkbox show: a sub-element is chosen and the level reaches the Rite. */
  showRite: boolean;
  /** "Practice" or "Communion" for the chosen sub-element; null without one. */
  riteLabel: string | null;
  /** The Rite is completed for the chosen sub-element. */
  riteDone: boolean;
  /** The Imprint choice shows once the Rite is completed. */
  showImprint: boolean;
  /** The chosen sub-element's Imprints, the options of the Imprint choice. */
  imprints: CallingImprint[];
}

/** The Master part of the Calling step; null for another Calling or below the Discovery level. */
export function masterStep(c: Character, d: GameData): MasterStep | null {
  if (c.calling !== 'master' || c.level < d.calling.levels.discovery) return null;
  const state = masterState(c, d);
  const sub = state?.sub ?? null;
  const showRite = sub !== null && c.level >= d.calling.levels.rite;
  const riteDone = showRite && c.riteSubElement === sub!.id;
  return {
    options: subElementOptions(c, d),
    state,
    showRite,
    riteLabel: sub ? (sub.rite === 'practice' ? 'Practice' : 'Communion') : null,
    riteDone,
    showImprint: riteDone,
    imprints: sub?.imprints ?? [],
  };
}

/**
 * Clears the Master's stale choices. Another Calling clears every Master field under "Master choices". For a Master, a
 * sub-element that is missing (below the Discovery level, or no longer offered) clears them under "Master sub-element";
 * otherwise the Rite and Imprint go when the Rite is not completed for this sub-element ("Master Rite and Imprint") or
 * the Imprint is not one of its Imprints ("Master Imprint").
 */
function clearStale(c: Character, d: GameData): { character: Character; cleared: string[] } {
  if (c.calling !== 'master') {
    if (c.subElement === null && c.riteSubElement === null && c.imprint === null)
      return { character: c, cleared: [] };
    return {
      character: { ...c, subElement: null, riteSubElement: null, imprint: null },
      cleared: ['Master choices'],
    };
  }
  const M = d.calling.levels;
  const sub =
    c.level >= M.discovery ? subElementOptions(c, d).find((s) => s.id === c.subElement) : undefined;
  const riteFits = sub !== undefined && c.level >= M.rite && c.riteSubElement === sub.id;
  if (!sub && (c.subElement !== null || c.riteSubElement !== null || c.imprint !== null))
    return {
      character: { ...c, subElement: null, riteSubElement: null, imprint: null },
      cleared: ['Master sub-element'],
    };
  if (sub && !riteFits && (c.riteSubElement !== null || c.imprint !== null))
    return {
      character: { ...c, riteSubElement: null, imprint: null },
      cleared: ['Master Rite and Imprint'],
    };
  if (sub && c.imprint !== null && !sub.imprints.some((i) => i.id === c.imprint))
    return { character: { ...c, imprint: null }, cleared: ['Master Imprint'] };
  return { character: c, cleared: [] };
}

/** The Master's open choices, worded as the validator and the builder show them. */
function openChoices(c: Character, d: GameData): string[] {
  const M = d.calling.levels;
  if (c.level < M.discovery || !subElementOptions(c, d).length) return [];
  const st = masterState(c, d);
  if (!st) return [`Level ${M.discovery}: choose your sub-element`];
  if (c.level >= M.rite && c.riteSubElement === st.sub.id && !st.imprint)
    return [`Level ${M.rite}: choose your Imprint`];
  return [];
}

/** Master Calling text for the sheet and the PDF reference page, in level order, honouring the Unawakened fallback. */
function entries(c: Character, d: GameData): CallingEntry[] {
  const st = masterState(c, d);
  if (!st) return [];
  const { sub, imprint } = st;
  const L = d.calling.levels;
  const base = `calling:master:${c.el1}:${sub.id}`;
  const out: CallingEntry[] = [];
  const add = (heading: string, text: string, rule: string | null) =>
    out.push({ heading, text, rule });
  add(
    `${sub.signature.name} (Calling, level ${L.discovery}) - ${sub.signature.cost}`,
    sub.signature.text,
    `${base}:signature`,
  );
  add(`${sub.twist.name} (level ${L.discovery})`, sub.twist.text, `${base}:twist`);
  if (c.level >= L.deepening)
    add(`${sub.deepening.name} (level ${L.deepening})`, sub.deepening.text, `${base}:deepening`);
  if (c.level >= L.rite) {
    if (imprint)
      add(
        `${imprint.name} Imprint (level ${L.rite}) - ${imprint.theme}`,
        imprint.trait,
        `${base}:imprint:${imprint.id}:trait`,
      );
    else
      add(
        `Unawakened ${sub.name} (level ${L.rite})`,
        `${d.calling.unawakened} ${sub.riteText}`,
        `${base}:rite`,
      );
  }
  if (c.level >= L.body && imprint)
    add(
      `${sub.body.name} (level ${L.body})`,
      `${sub.body.text} ${imprint.name}: ${imprint.body}`,
      `${base}:body`,
    );
  if (c.level >= L.apex && imprint)
    add(
      `${sub.apex.name} (level ${L.apex})`,
      `${sub.apex.text} ${imprint.name}: ${imprint.apex}`,
      `${base}:apex`,
    );
  return out;
}

export const master: CallingImpl = {
  name: CALLING_NAME.master,
  description:
    'Master: one element of the six. Full element-band access. +1 chakra at every even level.',
  clause: (text) => clauseOf('master', text),
  clearStale,
  openChoices,
  entries,
  // Elemental Resistance: the main element's damage types (shared with the Weaver, callingAffinity.ts).
  resistanceOptions: mainElementResistances,
  otherResistances: otherMainElementResistances,
  primaryElements: (c) => [c.el1],
  affinityPickers: () => ({
    elements: 'one',
    elementsNote: null,
    mainElement: false,
    blendNote: null,
  }),
  affinityLabel: (c) => EL_NAME[c.el1],
  mainElementNote: () => null,
  mainAbility: mainElementAbility,
  settleAffinity: (c) => {
    const el1 = BASE_ELEMENTS.includes(c.el1) ? c.el1 : 'fire';
    return { ...c, el1, mainElement: el1 };
  },
  damageTypes: (c, d) => damageTypesFor(d, [c.el1]),
  secondaryElement: () => null,
  affinityIssue: () => null,
};
