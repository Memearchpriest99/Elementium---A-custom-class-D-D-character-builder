import { class5e } from './dataStore';
import { at, type Casting } from './spec';

/**
 * Casting chassis: spell slots from the class tables of the snapshot (`src/data/5e/classes.json`, docs/sim-data.md) by
 * progression. Full, half and artificer slots are the tables of the Wizard, Paladin and Artificer (identical for every
 * class of that progression, checked by a test); a third caster (Eldritch Knight, Arcane Trickster) and pact magic
 * are the standard 2014 tables, which the snapshot keeps only inside subclass and Warlock columns.
 */
const THIRD: [number, number[]][] = [
  [3, [2]],
  [4, [3]],
  [7, [4, 2]],
  [10, [4, 3]],
  [13, [4, 3, 2]],
  [16, [4, 3, 3]],
  [19, [4, 3, 3, 1]],
];

const trim = (a: number[]): number[] => {
  const out = [...a];
  while (out.length > 0 && out[out.length - 1] === 0) out.pop();
  return out;
};

export interface SlotInfo {
  /** slots per spell level, index 0 = 1st level (trailing zeros removed) */
  slots: number[];
  /** pact magic: the slots come back on a short rest */
  pact: boolean;
}

export function slotsAt(progression: Casting['progression'], level: number): SlotInfo {
  switch (progression) {
    case 'full':
    case 'half':
    case 'artificer': {
      const cls =
        progression === 'full' ? 'Wizard' : progression === 'half' ? 'Paladin' : 'Artificer';
      const row = class5e(cls).table[level - 1];
      return { slots: trim(row?.slots ?? []), pact: false };
    }
    case 'third': {
      let s: number[] = [];
      for (const [from, slots] of THIRD) if (level >= from) s = slots;
      return { slots: s, pact: false };
    }
    case 'pact': {
      const n = level >= 17 ? 4 : level >= 11 ? 3 : level >= 2 ? 2 : 1;
      const lv = Math.min(5, Math.ceil(level / 2));
      const slots = Array<number>(lv).fill(0);
      slots[lv - 1] = n;
      return { slots, pact: true };
    }
  }
}

/** Cantrips known: the spec's progression, else the class table of `casting.class`. */
export function cantripsAt(casting: Casting, level: number): number {
  if (casting.cantrips !== undefined) return at(casting.cantrips, level);
  const prog = class5e(casting.class).cantripProgression;
  return prog?.[level - 1] ?? 0;
}
