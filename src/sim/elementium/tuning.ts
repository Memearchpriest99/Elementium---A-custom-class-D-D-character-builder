import type { Dice } from '../math';

export const dice = (n: number, s: number): Dice => ({ avg: (n * (s + 1)) / 2, max: n * s });

/**
 * The node and feature numbers the model reads, in one place, so a proposed change can be priced by overriding them
 * (a scratch test sets `TUNING` and calls `resetTuning`). The defaults restate the current text of `abilities.json`,
 * `elementium.json` and the Calling data; keep them in step when the data changes.
 */
export const TUNING = {
  /** Searing Bolt: extra damage on the first bolt that hits each turn. */
  searing: { avg: 2, max: 2 },
  /** Searing Aftermath: most chi one Blast gives back. */
  refundCap: 1,
  /** Cinder Bolts: share of the proficiency bonus dealt to each creature near the target (half, rounded up). */
  cinderShare: 0.5,
  /** Searing Aftermath: burn per tick as a multiple of Elementium level (a sixth). */
  aftermathMult: 1 / 6,
  /** Inferno Bolts: burning damage per creature per round (1d4). */
  infernoDmg: 2.5,
  /** Overheat: uses per day (once per long rest). */
  overheatUses: 1,
  /** Elemental Body (level 14) exists; switched off only to price it. */
  bodyEnabled: true,
  /** Levels below this one: the bonus-action bolt costs no chi. */
  freeBonusBoltBelow: 5,
  /** Wild Heart: chance the persistent beast was destroyed in the last fight, so round 1 spends the Action to summon it again. */
  beastDownPerFight: 1 / 3,
  /** Wolf Apex: attacks the second beast makes per command (none: only one beast attacks). */
  secondBeastAttacks: 0,
  /** Archivist: the studied-type bonus applies once per turn instead of on every hit. */
  archivistPerTurn: true,
  /** Blade Swarm: blade count from proficiency bonus, and the blade die before the Cleaver step (d4). */
  blade: {
    count: (prof: number) => Math.floor(prof / 2),
    base: ((): number => 4) as (level: number) => number,
  },
};
export const DEFAULT_TUNING = { ...TUNING, blade: { ...TUNING.blade } };
export const resetTuning = () =>
  Object.assign(TUNING, DEFAULT_TUNING, { blade: { ...DEFAULT_TUNING.blade } });
