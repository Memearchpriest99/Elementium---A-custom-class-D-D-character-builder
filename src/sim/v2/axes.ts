/** The six axes of the balance model (docs/sim-v2.md). */
export const AXES6 = [
  'damage',
  'survivability',
  'support',
  'control',
  'mobility',
  'utility',
] as const;
export type Axis6 = (typeof AXES6)[number];

export const AXIS6_LABEL: Record<Axis6, string> = {
  damage: 'Damage',
  survivability: 'Survivability',
  support: 'Support',
  control: 'Control',
  mobility: 'Mobility',
  utility: 'Utility',
};

export type Scores = Record<Axis6, number>;

/** The levels every build is scored at. */
export const SCORE_LEVELS = [2, 5, 8, 11, 15, 18] as const;
export type ScoreLevel = (typeof SCORE_LEVELS)[number];

/** A build passes a level when each axis ratio (build / baseline mean) is inside the band. */
export const BAND = { lo: 0.8, hi: 1.2 } as const;
export const inBand = (ratio: number) => ratio >= BAND.lo && ratio <= BAND.hi;
