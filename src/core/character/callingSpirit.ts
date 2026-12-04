// The Spirit's Calling (Light and Dark): its picks per level beat, Dip mixes, Turnings, second tastes, Rank, level
// gates, stale-choice clearing, open choices and sheet entries. Other Callings never read these rules.
import { damageTypesFor } from './callingAffinity';
import { setOrderedPick } from './orderedPicks';
import type { SpiritMix } from '../../data/schemas';
import type { CallingEntry, CallingImpl } from './calling';
import type { Character } from './character';
import type { GameData } from './derived';
import { CALLING_NAME, capitalise, clauseOf } from './callingText';

export type SpiritSide = 'light' | 'dark';
export type SpiritTurning = 'dawn' | 'dusk' | 'twilight';
type SpiritBeatData = GameData['spirit']['picks'][number];

/** Light or Dark features a Spirit has picked by this level (levels 3, 7 and 14), in order. */
export const spiritPicksAt = (c: Character, d: GameData): SpiritSide[] => {
  const beats = d.spirit.picks.filter((p) => c.level >= p.level).length;
  return c.spiritPicks.slice(0, beats);
};

/** Picks the Spirit still has to make at this level. */
export const spiritPicksNeeded = (c: Character, d: GameData) =>
  d.spirit.picks.filter((p) => c.level >= p.level).length;

/** Which side the first two picks lean toward ('even' with one of each). It gates the Turning and the Dip. */
export function spiritLean(c: Character): SpiritSide | 'even' | null {
  const first = c.spiritPicks.slice(0, 2);
  if (first.length < 2) return first.length === 1 ? first[0]! : null;
  const light = first.filter((p) => p === 'light').length;
  return light === 1 ? 'even' : light === 2 ? 'light' : 'dark';
}

/** Your Rank in a side's Aspect: picks from it, plus 1 from a Turning on that side (Twilight: both sides). */
export function spiritRank(c: Character, d: GameData, side: SpiritSide): number {
  if (c.calling !== 'spirit' || c.level < d.spirit.levels.aspect) return 0;
  const picks = spiritPicksAt(c, d).filter((p) => p === side).length;
  const t = c.level >= d.spirit.levels.turning ? c.spiritTurning : null;
  const bonus =
    t === 'twilight' || (t === 'dawn' && side === 'light') || (t === 'dusk' && side === 'dark')
      ? 1
      : 0;
  return picks + bonus;
}

/** Turnings the first two picks allow: an uneven split only its own side, an even split any. */
export function spiritTurningOptions(c: Character): SpiritTurning[] {
  const lean = spiritLean(c);
  if (c.spiritPicks.length < 2) return [];
  return lean === 'even' ? ['dawn', 'dusk', 'twilight'] : lean === 'light' ? ['dawn'] : ['dusk'];
}

/** Dip mixes on offer: the leaning side's, or both sides at an even split. */
export function spiritMixOptions(c: Character, d: GameData): SpiritMix[] {
  const lean = spiritLean(c);
  if (c.spiritPicks.length < 2 || lean === null) return [];
  return d.spirit.dip.filter((m) => lean === 'even' || m.side === lean);
}

/** The side the second taste mixes with: the Turning's side, or the chosen one at Twilight. */
export const spiritTasteSideOf = (c: Character): SpiritSide | null =>
  c.spiritTurning === 'dawn'
    ? 'light'
    : c.spiritTurning === 'dusk'
      ? 'dark'
      : c.spiritTurning === 'twilight'
        ? c.spiritTasteSide
        : null;

/** Everything the Calling step shows for a Spirit, so the step renders it and re-derives none of it. */
export interface SpiritStep {
  rank: Record<SpiritSide, number>;
  /**
   * The beats reached by this level, each with the Light or Dark pick made there (null while open). A beat is enabled
   * only once every earlier beat is picked: picks are in order, so the player can only pick the next beat.
   */
  beats: {
    level: number;
    index: number;
    beat: SpiritBeatData;
    pick: SpiritSide | null;
    enabled: boolean;
  }[];
  picksNeeded: number;
  mixOptions: SpiritMix[];
  /** Dip mix: from level 7, once two picks are made. */
  showMix: boolean;
  turningOptions: SpiritTurning[];
  /** Turning: from level 10, once two picks are made. */
  showTurning: boolean;
  /** Second taste: from level 15. */
  showTaste: boolean;
  tasteSide: SpiritSide | null;
  /** The taste side is chosen by the player only at Twilight. */
  showTasteSide: boolean;
}

/** The Spirit step's view, or null for a non-Spirit or below the Aspect level. */
export function spiritStep(c: Character, d: GameData): SpiritStep | null {
  if (c.calling !== 'spirit' || c.level < d.spirit.levels.aspect) return null;
  const L = d.spirit.levels;
  const turningOptions = spiritTurningOptions(c);
  const mixOptions = spiritMixOptions(c, d);
  return {
    rank: { light: spiritRank(c, d, 'light'), dark: spiritRank(c, d, 'dark') },
    beats: d.spirit.picks
      .map((beat, index) => ({
        level: beat.level,
        index,
        beat,
        pick: c.spiritPicks[index] ?? null,
        enabled: index <= c.spiritPicks.length,
      }))
      .filter((b) => c.level >= b.level),
    picksNeeded: spiritPicksNeeded(c, d),
    mixOptions,
    showMix: c.level >= L.deepening && mixOptions.length > 0,
    turningOptions,
    showTurning: c.level >= L.turning && turningOptions.length > 0,
    showTaste: c.level >= L.apex,
    tasteSide: spiritTasteSideOf(c),
    showTasteSide: c.level >= L.apex && c.spiritTurning === 'twilight',
  };
}

const hasSpiritChoices = (c: Character) =>
  c.spiritPicks.length > 0 ||
  c.spiritTurning !== null ||
  c.spiritMix !== null ||
  c.spiritTaste !== null ||
  c.spiritTasteSide !== null;

/**
 * Clears the Spirit's stale choices. Another Calling keeps none; otherwise each choice is checked against its level and
 * the picks made so far, in order (a change of picks can rule out the Turning, then the Dip mix, then the taste side).
 */
export function spiritClearStale(
  c: Character,
  d: GameData,
): { character: Character; cleared: string[] } {
  const cleared: string[] = [];
  if (c.calling !== 'spirit') {
    if (!hasSpiritChoices(c)) return { character: c, cleared };
    cleared.push('Spirit choices');
    return {
      character: {
        ...c,
        spiritPicks: [],
        spiritTurning: null,
        spiritMix: null,
        spiritTaste: null,
        spiritTasteSide: null,
      },
      cleared,
    };
  }
  let out = c;
  const clear = (label: string, patch: Partial<Character>) => {
    out = { ...out, ...patch };
    cleared.push(label);
  };
  const S = d.spirit.levels;
  const needed = spiritPicksNeeded(out, d);
  if (out.spiritPicks.length > needed)
    clear('Spirit picks', { spiritPicks: out.spiritPicks.slice(0, needed) });
  if (
    out.spiritTurning &&
    (out.level < S.turning || !spiritTurningOptions(out).includes(out.spiritTurning))
  )
    clear('Spirit Turning', { spiritTurning: null });
  if (
    out.spiritMix &&
    (out.level < S.deepening || !spiritMixOptions(out, d).some((m) => m.id === out.spiritMix))
  )
    clear('Spirit Dip mix', { spiritMix: null });
  if (out.spiritTaste && out.level < S.apex) clear('Spirit second taste', { spiritTaste: null });
  if (out.spiritTasteSide && (out.spiritTurning !== 'twilight' || out.level < S.apex))
    clear('Spirit taste side', { spiritTasteSide: null });
  return { character: out, cleared };
}

/** What a Spirit still has to choose, as open choices. Empty for another Calling. */
export function spiritOpenChoices(c: Character, d: GameData): string[] {
  if (c.calling !== 'spirit') return [];
  const L = d.spirit.levels,
    out: string[] = [];
  const need = spiritPicksNeeded(c, d);
  d.spirit.picks.forEach((p, i) => {
    if (c.level >= p.level && !c.spiritPicks[i])
      out.push(
        `Level ${p.level}: choose a Light or Dark feature (${p.light.name} or ${p.dark.name})`,
      );
  });
  if (c.level >= L.deepening && need >= 2 && !c.spiritMix)
    out.push(`Level ${L.deepening}: choose your Dip mix`);
  if (c.level >= L.turning && !c.spiritTurning) out.push(`Level ${L.turning}: choose your Turning`);
  if (c.level >= L.apex && !c.spiritTaste)
    out.push(`Level ${L.apex}: choose the element of your second taste`);
  if (c.level >= L.apex && c.spiritTurning === 'twilight' && !c.spiritTasteSide)
    out.push(`Level ${L.apex}: choose the side your second taste mixes with`);
  if (c.spiritTurning && !spiritTurningOptions(c).includes(c.spiritTurning))
    out.push('Your Turning does not match your picks');
  return out;
}

/** The Spirit's Calling for the sheet and the PDF reference page, in level order. Empty for another Calling. */
export function spiritEntries(c: Character, d: GameData): CallingEntry[] {
  const S = d.spirit,
    L = S.levels,
    out: CallingEntry[] = [];
  if (c.calling !== 'spirit' || c.level < L.aspect) return out;
  const add = (heading: string, text: string, rule: string | null = null) =>
    out.push({ heading, text, rule });
  const rl = spiritRank(c, d, 'light'),
    rd = spiritRank(c, d, 'dark');
  add(
    `${S.aspect.name} (Calling, level ${L.aspect})`,
    `${S.aspect.text} Your Rank: Dawn ${rl}, Dusk ${rd}.`,
    'calling:spirit:aspect',
  );
  const picks = spiritPicksAt(c, d);
  S.picks.forEach((beat, i) => {
    const side = picks[i];
    if (!side || c.level < beat.level) return;
    const f = beat[side];
    add(
      `${f.name} (${capitalise(side)}, level ${beat.level})${f.cost ? ` - ${f.cost}` : ''}`,
      f.text,
      `calling:spirit:pick:${beat.level}:${side}`,
    );
    if (f.twist)
      add(
        `Twist, ${f.twist.name} (level ${beat.level})`,
        f.twist.text,
        `calling:spirit:pick:${beat.level}:${side}:twist`,
      );
  });
  const mix = c.spiritMix ? S.dip.find((m) => m.id === c.spiritMix) : undefined;
  if (mix && c.level >= L.deepening) {
    add(
      `${mix.name} (Dip: ${capitalise(mix.element)}, ${capitalise(mix.side)}, level ${L.deepening})${mix.kind === 'feature' ? '' : ` - ${mix.kind}`}`,
      mix.text,
      `calling:spirit:dip:${mix.id}`,
    );
  }
  if (c.level >= L.turning) {
    const t = c.spiritTurning ? S.turnings[c.spiritTurning] : null;
    if (t) {
      add(`${t.name} Turning (level ${L.turning})`, `${t.prompt} ${t.rank}.`);
      if (c.level >= L.body) add(`${t.body} (level ${L.body})`, 'Elemental Body takes this form.');
      if (c.level >= L.apex)
        add(
          `${t.apex.name} (Apex, level ${L.apex})`,
          t.apex.text,
          `calling:spirit:turning:${c.spiritTurning}:apex`,
        );
    } else add(`Unplayed Turning (level ${L.turning})`, `${S.unawakened} ${S.turningIntro}`);
  }
  if (c.level >= L.apex) {
    add(
      `${S.equilibrium.name} (level ${L.apex}) - ${S.equilibrium.cost}`,
      S.equilibrium.text,
      'calling:spirit:equilibrium',
    );
    if (c.spiritTaste) {
      const side = spiritTasteSideOf(c);
      add(
        `Taste of ${capitalise(c.spiritTaste)} (level ${L.apex})${side ? ` - ${capitalise(side)}` : ''}`,
        `${S.tastes[c.spiritTaste] ?? ''} ${S.tasteIntro}`.trim(),
        `calling:spirit:taste:${c.spiritTaste}`,
      );
    }
  }
  return out;
}

/** The Spirit's implementation of the Calling interface. */
export const spiritCalling: CallingImpl = {
  name: CALLING_NAME.spirit,
  description: 'Spirit: Light and Dark. Main ability is Wisdom. +1 chakra every third level.',
  clause: (text) => clauseOf('spirit', text),
  clearStale: spiritClearStale,
  openChoices: spiritOpenChoices,
  entries: spiritEntries,
  // Elemental Resistance: radiant or necrotic (Light, Dark). A Spirit's Light or Dark deals one type only, so it gains none.
  resistanceOptions: (_c, d) => damageTypesFor(d, ['light', 'dark']),
  otherResistances: () => [],
  primaryElements: () => ['light', 'dark'],
  affinityPickers: () => ({
    elements: 'none',
    elementsNote: 'Spirit bends Light and Dark, so there is no base element to pick.',
    mainElement: false,
    blendNote: null,
  }),
  affinityLabel: () => 'Light + Dark',
  mainElementNote: () => null,
  mainAbility: () => 'wis',
  settleAffinity: (c) => ({
    ...c,
    el1: 'light',
    el2: 'dark',
    mainElement: 'light',
  }),
  damageTypes: (_c, d) => damageTypesFor(d, ['light', 'dark']),
  secondaryElement: () => null,
  affinityIssue: () => null,
};

/**
 * Sets the Spirit's pick at beat `index`. The open beat (every earlier one picked) takes its own index, a beat past the
 * open one is refused, and clearing (null) clears the picks after it too, so no pick is left after a gap.
 */
export function setSpiritPick(c: Character, index: number, side: SpiritSide | null): Character {
  const spiritPicks = setOrderedPick(c.spiritPicks, index, side);
  return spiritPicks ? { ...c, spiritPicks } : c;
}
